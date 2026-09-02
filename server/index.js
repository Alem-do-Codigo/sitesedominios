import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import nodemailer from 'nodemailer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');
// Signs storefront-customer session tokens — separate from the platform's own Supabase Auth,
// since a shopper logging into a merchant's store has no relationship to auth.users at all.
const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET || 'dev_customer_secret_change_me';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Supabase Client. Prefer the service role key so server-side reads (listing
// every project's domain to restore published sites, etc.) aren't silently filtered by
// RLS policies written for authenticated browser sessions.
const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || '').trim();
const supabase = createClient(supabaseUrl, supabaseKey);

// Mail transporter for form-submission notifications. One shared SMTP relay (e.g. Resend)
// sends on behalf of every client form — users only configure a destination email in their
// form settings, never SMTP credentials of their own. Left unconfigured in dev; notify route
// no-ops with a warning instead of crashing when SMTP_HOST is unset.
const mailTransporter = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_PORT === '465',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
    : null;

import { syncProjectData } from './utils/dbSync.js';
import { checkAndPublishScheduledPosts } from './utils/scheduledPublish.js';

const app = express();
const port = process.env.PORT || 3001;

// Where published client sites (and the domain-routing .htaccess) live. On Hostinger the
// deployed repo sits inside an extra "nodejs" folder that gets wiped on every deploy, while
// the real Apache document root is its sibling — set PUBLIC_HTML_DIR to that absolute path
// in production. Defaults to a repo-relative path for local dev, where no such split exists.
const PUBLIC_HTML_DIR = process.env.PUBLIC_HTML_DIR
    ? path.resolve(process.env.PUBLIC_HTML_DIR)
    : path.join(__dirname, '..', 'public_html');

// Shared-IP domain routing (one folder + Host-header .htaccess rewrite for every client
// domain) turned out unreliable on Hostinger's shared edge network. When DOMAINS_BASE_DIR is
// set, each client domain gets its own real, natively-recognized website instead — the domain
// must first be connected to this Hostinger account (creates domains/<domain>/public_html/),
// then we publish straight into that folder. Falls back to the old shared-folder layout when
// unset, so local dev keeps working without any of this.
const DOMAINS_BASE_DIR = process.env.DOMAINS_BASE_DIR
    ? path.resolve(process.env.DOMAINS_BASE_DIR)
    : null;

// Express's static/sendFile helpers 404 by default on any path with a dot-prefixed
// segment (dotfiles: 'ignore', a security default meant for things like .env or .git).
// Some deployments/dev checkouts sit under a folder like ".gemini" or ".config", which
// isn't a secret to hide — it's just where the repo happens to live — so without this
// override every static file under such a path would wrongly 404 even though it exists.
const STATIC_OPTS = { dotfiles: 'allow' };

function getClientDir(domain) {
    return DOMAINS_BASE_DIR
        ? path.join(DOMAINS_BASE_DIR, domain, 'public_html')
        : path.join(PUBLIC_HTML_DIR, 'clientes', domain);
}

app.use(cors());

// ===== STRIPE ROUTES =====
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
    
    let event;
    try {
        if (endpointSecret) {
            event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
        } else {
            event = JSON.parse(req.body.toString());
        }
    } catch (err) {
        console.error('Webhook Error:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        const userId = session.client_reference_id;
        const customerId = session.customer;

        if (userId) {
            const { error } = await supabase
                .from('profiles')
                .update({ plan_status: 'active', stripe_customer_id: customerId })
                .eq('id', userId);
            
            if (error) console.error('Error updating user plan:', error);
            else console.log(`User ${userId} plan activated!`);
        }
    }
    res.json({ received: true });
});

app.use(express.json({ limit: '50mb' }));

app.post('/api/stripe/create-checkout-session', async (req, res) => {
    const { userId, userEmail, returnUrl } = req.body;
    
    try {
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'brl',
                        product_data: {
                            name: 'Plano Inicial - Blokix',
                        },
                        unit_amount: 4900,
                        recurring: { interval: 'month' }
                    },
                    quantity: 1,
                },
            ],
            mode: 'subscription',
            success_url: `${returnUrl}?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${returnUrl}`,
            client_reference_id: userId,
            customer_email: userEmail,
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error('Stripe Checkout Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// ===== STORE (LOJA VIRTUAL) STRIPE ROUTES =====
// Separate from the routes above: those handle Blokix's own subscription billing with the
// platform's Stripe account. These handle checkout for each project's own store, using the
// secret key the project owner pasted into store_settings.payment_providers.stripe.secret_key.
// No webhook is used here (each store owner would otherwise have to configure their own Stripe
// webhook, which breaks the "just paste your key" simplicity) — payment is instead confirmed
// when the customer's browser is redirected back from Stripe with the session id.

async function getProjectStripeSecretKey(projectId) {
    const { data, error } = await supabase
        .from('store_settings')
        .select('payment_providers')
        .eq('project_id', projectId)
        .single();

    if (error || !data) return null;
    const stripeConfig = data.payment_providers?.stripe;
    if (!stripeConfig?.enabled || !stripeConfig?.secret_key) return null;
    return stripeConfig.secret_key;
}

app.post('/api/store/create-checkout-session', async (req, res) => {
    const { projectId, orderId, returnUrl } = req.body;

    if (!projectId || !orderId || !returnUrl) {
        return res.status(400).json({ error: 'projectId, orderId e returnUrl são obrigatórios.' });
    }

    try {
        const secretKey = await getProjectStripeSecretKey(projectId);
        if (!secretKey) {
            return res.status(400).json({ error: 'Stripe não está configurado para esta loja.' });
        }

        const { data: order, error: orderError } = await supabase
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .eq('project_id', projectId)
            .single();
        if (orderError || !order) return res.status(404).json({ error: 'Pedido não encontrado.' });

        const { data: items, error: itemsError } = await supabase
            .from('order_items')
            .select('*')
            .eq('order_id', orderId);
        if (itemsError || !items?.length) return res.status(404).json({ error: 'Itens do pedido não encontrados.' });

        const { data: storeSettings } = await supabase
            .from('store_settings')
            .select('currency')
            .eq('project_id', projectId)
            .single();
        const currency = (storeSettings?.currency || 'BRL').toLowerCase();

        const projectStripe = new Stripe(secretKey);
        const separator = returnUrl.includes('?') ? '&' : '?';
        const session = await projectStripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'payment',
            line_items: items.map(item => ({
                price_data: {
                    currency,
                    product_data: { name: item.title },
                    unit_amount: Math.round(item.unit_price * 100),
                },
                quantity: item.quantity,
            })),
            success_url: `${returnUrl}${separator}session_id={CHECKOUT_SESSION_ID}&order_id=${orderId}`,
            cancel_url: returnUrl,
            customer_email: order.customer_email || undefined,
            metadata: { order_id: orderId, project_id: projectId },
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error('Store Stripe Checkout Error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/store/confirm-order', async (req, res) => {
    const { projectId, orderId, sessionId } = req.body;

    if (!projectId || !orderId || !sessionId) {
        return res.status(400).json({ error: 'projectId, orderId e sessionId são obrigatórios.' });
    }

    try {
        const secretKey = await getProjectStripeSecretKey(projectId);
        if (!secretKey) return res.status(400).json({ error: 'Stripe não está configurado para esta loja.' });

        const projectStripe = new Stripe(secretKey);
        const session = await projectStripe.checkout.sessions.retrieve(sessionId);

        if (session.metadata?.order_id !== orderId || session.metadata?.project_id !== projectId) {
            return res.status(400).json({ error: 'Sessão não corresponde a este pedido.' });
        }

        const paid = session.payment_status === 'paid';
        if (paid) {
            await supabase
                .from('orders')
                .update({ status: 'paid', payment_status: 'paid' })
                .eq('id', orderId)
                .eq('project_id', projectId);
        }

        res.json({ paid, status: session.payment_status });
    } catch (error) {
        console.error('Store Stripe Confirm Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Checks a CEP against the store's configured delivery ranges. Deliberately a server
// route (not a direct anon-key REST read) — store_settings also holds the Stripe secret
// key and Pix key in the same row, so it can never be exposed to a public SELECT policy.
// Only { allowed: boolean } ever reaches the browser.
app.post('/api/store/check-cep', async (req, res) => {
    const { projectId, cep } = req.body;

    if (!projectId || !cep) {
        return res.status(400).json({ error: 'projectId e cep são obrigatórios.' });
    }

    const digits = String(cep).replace(/\D/g, '');
    if (digits.length !== 8) {
        return res.status(400).json({ error: 'CEP inválido.' });
    }

    try {
        const { data: storeSettings } = await supabase
            .from('store_settings')
            .select('delivery_cep_ranges')
            .eq('project_id', projectId)
            .single();

        const ranges = storeSettings?.delivery_cep_ranges || [];
        const cepNum = parseInt(digits, 10);
        const allowed = ranges.length === 0 || ranges.some((r) => {
            const from = parseInt(String(r.from || '').replace(/\D/g, ''), 10);
            const to = parseInt(String(r.to || '').replace(/\D/g, ''), 10);
            if (Number.isNaN(from) || Number.isNaN(to)) return false;
            return cepNum >= from && cepNum <= to;
        });

        res.json({ allowed });
    } catch (error) {
        console.error('Check CEP error:', error);
        res.status(500).json({ error: 'Erro ao verificar CEP.' });
    }
});

// ===== STORE CUSTOMER AUTH ROUTES =====
// Shopper accounts for the published storefront. Password hashing/JWT issuance happen only
// here — the browser never touches `customers.password_hash` directly (see customer_auth.sql).

function signCustomerToken(customerId, projectId) {
    return jwt.sign({ customerId, projectId }, CUSTOMER_JWT_SECRET, { expiresIn: '30d' });
}

function sanitizeCustomer(row) {
    if (!row) return null;
    const { password_hash, ...rest } = row;
    return rest;
}

app.post('/api/store/customer/register', async (req, res) => {
    const { projectId, fullName, email, password, phone, document } = req.body;
    if (!projectId || !fullName || !email || !password) {
        return res.status(400).json({ error: 'Nome, email e senha são obrigatórios.' });
    }

    try {
        const normalizedEmail = String(email).trim().toLowerCase();
        const passwordHash = await bcrypt.hash(password, 10);

        const { data, error } = await supabase
            .from('customers')
            .insert({
                project_id: projectId, full_name: fullName, email: normalizedEmail,
                password_hash: passwordHash, phone: phone || null, document: document || null, addresses: []
            })
            .select()
            .single();

        if (error) {
            if (error.code === '23505') return res.status(409).json({ error: 'Este email já está cadastrado.' });
            throw error;
        }

        res.json({ token: signCustomerToken(data.id, projectId), customer: sanitizeCustomer(data) });
    } catch (error) {
        console.error('Customer register error:', error);
        res.status(500).json({ error: 'Não foi possível criar a conta.' });
    }
});

app.post('/api/store/customer/login', async (req, res) => {
    const { projectId, email, password } = req.body;
    if (!projectId || !email || !password) {
        return res.status(400).json({ error: 'Email e senha são obrigatórios.' });
    }

    try {
        const normalizedEmail = String(email).trim().toLowerCase();
        const { data: customer, error } = await supabase
            .from('customers')
            .select('*')
            .eq('project_id', projectId)
            .eq('email', normalizedEmail)
            .maybeSingle();

        if (error) throw error;
        if (!customer || !customer.password_hash) {
            return res.status(401).json({ error: 'Email ou senha inválidos.' });
        }

        const valid = await bcrypt.compare(password, customer.password_hash);
        if (!valid) return res.status(401).json({ error: 'Email ou senha inválidos.' });

        res.json({ token: signCustomerToken(customer.id, projectId), customer: sanitizeCustomer(customer) });
    } catch (error) {
        console.error('Customer login error:', error);
        res.status(500).json({ error: 'Não foi possível entrar.' });
    }
});

app.get('/api/store/customer/me', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Não autenticado.' });

    try {
        const payload = jwt.verify(token, CUSTOMER_JWT_SECRET);

        const { data: customer, error: custError } = await supabase
            .from('customers')
            .select('*')
            .eq('id', payload.customerId)
            .eq('project_id', payload.projectId)
            .maybeSingle();
        if (custError || !customer) return res.status(401).json({ error: 'Sessão inválida.' });

        const { data: orders } = await supabase
            .from('orders')
            .select('*')
            .eq('customer_id', customer.id)
            .order('created_at', { ascending: false });

        res.json({ customer: sanitizeCustomer(customer), orders: orders || [] });
    } catch (error) {
        res.status(401).json({ error: 'Sessão inválida.' });
    }
});

// ===== FTP & DB SYNC ROUTES =====

// Middleware for Custom Domains
app.use((req, res, next) => {
    // Domains that bypass this and hit our main API/frontend
    const saasDomains = ['localhost', '127.0.0.1', 'blokix.com.br', 'www.blokix.com.br', 'meupainel.com', 'www.meupainel.com'];

    // Check if the request is for our main app or for the API
    if (saasDomains.includes(req.hostname) || req.path.startsWith('/api/')) {
        // Escape hatch for the local preview (/preview/<domain>/...): the HTML generated
        // by publishSite links to other pages/posts with root-relative hrefs like
        // "/post.html" — correct once the site is live on its real domain, but here it
        // resolves to this app's own root instead of staying under /preview/<domain>/.
        // If the click came from a preview page (Referer tells us), and that domain
        // actually has a matching file, send the browser into the preview folder instead
        // of falling through to the SaaS app/API.
        if (!req.path.startsWith('/preview/')) {
            const refererMatch = (req.headers.referer || '').match(/\/preview\/([^/]+)\//);
            if (refererMatch) {
                const previewDomain = refererMatch[1];
                const requestedFile = req.path === '/' ? '/index.html' : req.path;
                if (fs.existsSync(path.join(getClientDir(previewDomain), requestedFile))) {
                    return res.redirect(`/preview/${previewDomain}${requestedFile}${req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''}`);
                }
            }
        }
        return next();
    }

    const clientDomain = req.hostname.replace(/^www\./, '');
    const clientPath = getClientDir(clientDomain);
    
    if (fs.existsSync(clientPath)) {
        express.static(clientPath, STATIC_OPTS)(req, res, next);
    } else {
        res.status(404).send('Site não encontrado ou ainda não publicado.');
    }
});

// LOCAL PREVIEW: view a just-published site without needing DNS/hosts-file tricks.
// http://localhost:3001/preview/<domain>/ serves whatever was last published for that domain.
app.use('/preview/:domain', (req, res, next) => {
    const clientPath = getClientDir(req.params.domain);
    if (!fs.existsSync(clientPath)) {
        return res.status(404).send('Site não encontrado ou ainda não publicado.');
    }
    express.static(clientPath, STATIC_OPTS)(req, res, next);
});

// TEST DATABASE CONNECTION Endpoint
app.post('/api/db/test', async (req, res) => {
    const { host, user, password, database, port = 3306 } = req.body;
    try {
        const mysql = await import('mysql2/promise');
        const connection = await mysql.createConnection({ host, user, password, database, port: parseInt(port), connectTimeout: 10000 });
        await connection.query('SELECT 1');
        await connection.end();
        res.json({ success: true, message: 'Conexão com Banco de Dados bem sucedida!' });
    } catch (err) {
        console.error('Database Connection Error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

const ROOT_HTACCESS_CONTENT = `RewriteEngine On

# App principal - nao redirecionar
RewriteCond %{HTTP_HOST} ^(www\\.)?blokix\\.com\\.br$ [NC]
RewriteRule ^ - [L]

# Ja esta dentro de /clientes/ - nao redirecionar de novo
RewriteCond %{REQUEST_URI} ^/clientes/
RewriteRule ^ - [L]

# Redireciona qualquer outro dominio (com ou sem www) para a pasta do cliente
RewriteCond %{HTTP_HOST} ^(?:www\\.)?(.+)$ [NC]
RewriteRule ^(.*)$ /clientes/%1/$1 [L]
`;

// Escreve os arquivos publicados em disco. Extraída da rota HTTP abaixo para que o
// cron de posts agendados (server/utils/scheduledPublish.js) possa chamá-la direto,
// no mesmo processo, sem precisar de uma volta HTTP nele mesmo.
async function writePublishedFiles({ domain, files, assets = [], isFullPublish, expectedFileNames = null }) {
    if (!domain) return { success: false, message: 'Domínio não fornecido' };

    try {
        const cleanDomain = domain.replace(/^www\./, '');
        const clientDir = getClientDir(cleanDomain);

        if (!fs.existsSync(clientDir)) {
            fs.mkdirSync(clientDir, { recursive: true });
        }

        // Roteamento por Host-header via .htaccess só se aplica no modo de pasta
        // compartilhada (sem DOMAINS_BASE_DIR) — com cada domínio na sua própria pasta
        // nativa do Hostinger, o próprio painel já cuida do roteamento.
        if (!DOMAINS_BASE_DIR) {
            // Garante o roteamento por domínio no .htaccess da public_html real. O Hostinger
            // recria esse arquivo do zero (só com as diretivas do Passenger) numa reinstalação,
            // então mesclamos nossas regras no que já estiver lá em vez de só escrever quando o
            // arquivo não existe. Checamos por um trecho de código (não de comentário) porque o
            // texto dos comentários já apareceu com e sem acento em versões anteriores.
            const rootHtaccess = path.join(PUBLIC_HTML_DIR, '.htaccess');
            const existingHtaccess = fs.existsSync(rootHtaccess) ? fs.readFileSync(rootHtaccess, 'utf8') : '';
            if (!existingHtaccess.includes('/clientes/%1/$1')) {
                const separator = existingHtaccess.trim() ? '\n\n' : '';
                fs.writeFileSync(rootHtaccess, existingHtaccess + separator + ROOT_HTACCESS_CONTENT);
            }
        }

        // Limpa arquivos obsoletos se for publicação completa
        if (isFullPublish && fs.existsSync(clientDir)) {
            const currentFiles = fs.readdirSync(clientDir);
            // `files` may only contain what actually changed since the last publish
            // (incremental publish) — `expectedFileNames` is the full set that should
            // exist regardless of whether its content was resent, so orphan cleanup must
            // compare against that, not against `files`, or it would delete every
            // unchanged page. Falls back to `files` for older callers that don't send it.
            const publishedNames = new Set(expectedFileNames || files.map(f => f.name));

            for (const name of currentFiles) {
                const fullPath = path.join(clientDir, name);
                if (fs.lstatSync(fullPath).isFile()) {
                    const isHtmlOrConfig = name.endsWith('.html') || name === 'sitemap.xml' || name === 'robots.txt' || name === '.htaccess';
                    if (isHtmlOrConfig && !publishedNames.has(name)) {
                        fs.unlinkSync(fullPath);
                    }
                }
            }
        }

        for (const file of files) {
            const filePath = path.join(clientDir, file.name);
            const content = file.encoded ? Buffer.from(file.content, 'base64').toString('utf8') : file.content;
            fs.writeFileSync(filePath, content);
        }

        if (assets.length > 0) {
            const assetsDir = path.join(clientDir, 'assets');
            if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });
            for (const asset of assets) {
                if (asset.name && asset.content) {
                    const assetPath = path.join(assetsDir, asset.name);
                    const base64Data = asset.content.replace(/^data:([A-Za-z-+\/]+);base64,/, '');
                    fs.writeFileSync(assetPath, Buffer.from(base64Data, 'base64'));
                }
            }
        }
        return { success: true, message: 'Arquivos publicados localmente com sucesso!' };
    } catch (err) {
        console.error('Local Publish Error:', err);
        return { success: false, message: err.message };
    }
}

// LOCAL PUBLISH Endpoint
app.post('/api/publish/local', async (req, res) => {
    const { domain, files, assets = [], isFullPublish, expectedFileNames = null } = req.body;
    const result = await writePublishedFiles({ domain, files, assets, isFullPublish, expectedFileNames });
    res.status(result.success ? 200 : (domain ? 500 : 400)).json(result);
});

// DELETE PAGE Endpoint
app.post('/api/publish/delete-page', async (req, res) => {
    const { domain, slug } = req.body;
    if (!domain || !slug) {
        return res.status(400).json({ success: false, message: 'Parâmetros insuficientes' });
    }

    try {
        const cleanDomain = domain.replace(/^www\./, '');
        const clientDir = getClientDir(cleanDomain);

        let fileName = `${slug}.html`;
        if (slug === 'index' || !slug) {
            fileName = 'index.html';
        }

        const filePath = path.join(clientDir, fileName);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        res.json({ success: true, message: 'Arquivo da página excluído com sucesso!' });
    } catch (err) {
        console.error('Delete page file error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});


// DATABASE SYNC Endpoint
app.post('/api/db/sync', async (req, res) => {
    const { projectId, host, user, password, database, port = 3306 } = req.body;
    if (!projectId || !host || !user || !database) {
        return res.status(400).json({ success: false, message: 'Parâmetros incompletos.' });
    }
    try {
        // Pass Supabase client instead of local pool
        await syncProjectData(supabase, projectId, { host, user, password, database, port });
        res.json({ success: true, message: 'Banco de dados sincronizado!' });
    } catch (err) {
        console.error('DB Sync Error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ===== PUBLISHED SITES RESTORE =====
// public_html/clientes/<domain> normally survives redeploys now (PUBLIC_HTML_DIR points
// outside the Git-managed tree in production), but a full delete-and-reinstall of the
// Hostinger site wipes it too. Each publish mirrors its output to the "published-sites"
// Supabase Storage bucket, so we can rebuild it here on boot in that case.
async function restoreDomainFromStorage(domain) {
    const clientDir = getClientDir(domain);
    if (fs.existsSync(path.join(clientDir, 'index.html'))) return false; // already present, nothing to do

    const { data: rootEntries, error: rootError } = await supabase.storage.from('published-sites').list(domain);
    if (rootError) {
        console.error(`Erro ao listar '${domain}' no Storage:`, rootError.message || rootError);
        return false;
    }
    if (!rootEntries || rootEntries.length === 0) return false;

    fs.mkdirSync(clientDir, { recursive: true });

    const downloadInto = async (remotePrefix, localDir, entries) => {
        for (const entry of entries) {
            if (!entry.id) continue; // folders have no id; handled separately below
            const { data: blob, error: downloadError } = await supabase.storage
                .from('published-sites')
                .download(`${remotePrefix}/${entry.name}`);
            if (downloadError || !blob) continue;
            const buffer = Buffer.from(await blob.arrayBuffer());
            fs.writeFileSync(path.join(localDir, entry.name), buffer);
        }
    };

    await downloadInto(domain, clientDir, rootEntries);

    const hasAssetsFolder = rootEntries.some(e => e.name === 'assets' && !e.id);
    if (hasAssetsFolder) {
        const { data: assetEntries } = await supabase.storage.from('published-sites').list(`${domain}/assets`);
        if (assetEntries && assetEntries.length > 0) {
            const assetsDir = path.join(clientDir, 'assets');
            fs.mkdirSync(assetsDir, { recursive: true });
            await downloadInto(`${domain}/assets`, assetsDir, assetEntries);
        }
    }

    console.log(`♻️  Site de ${domain} restaurado a partir do Supabase Storage`);
    return true;
}

async function restoreAllPublishedSites() {
    const { data: projects, error } = await supabase.from('projects').select('domain, is_test').not('domain', 'is', null);
    if (error) {
        console.error('Erro ao listar projetos do Supabase para restauração:', error.message || error);
        return;
    }
    if (!projects) return;

    const domains = [...new Set(projects.filter(p => !p.is_test).map(p => p.domain?.replace(/^www\./, '')).filter(Boolean))];
    let restoredCount = 0;
    for (const domain of domains) {
        try {
            if (await restoreDomainFromStorage(domain)) restoredCount++;
        } catch (err) {
            console.error(`Falha ao restaurar ${domain} do Supabase Storage:`, err.message);
        }
    }
    console.log(`♻️  Checagem de sites publicados: ${domains.length} domínio(s), ${restoredCount} restaurado(s) do Storage`);
}

app.post('/api/publish/restore', async (req, res) => {
    try {
        const { domain } = req.body || {};
        if (domain) {
            await restoreDomainFromStorage(domain.replace(/^www\./, ''));
        } else {
            await restoreAllPublishedSites();
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ===== FORM SUBMISSION NOTIFICATIONS =====
// Called by a Supabase Database Webhook (trigger on public.submissions AFTER INSERT) —
// not by the browser. This keeps SMTP credentials off every published client site and
// works uniformly regardless of where the submission came from (live app, published
// static site, or a future integration), since it reacts to the database row itself.
app.post('/api/webhooks/form-submission', async (req, res) => {
    try {
        const secret = req.headers['x-webhook-secret'];
        if (!process.env.FORM_WEBHOOK_SECRET || secret !== process.env.FORM_WEBHOOK_SECRET) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const submission = req.body?.record;
        if (!submission?.form_id) {
            return res.status(400).json({ error: 'Missing submission record' });
        }

        const { data: form, error: formError } = await supabase
            .from('forms')
            .select('title, schema, settings')
            .eq('id', submission.form_id)
            .single();

        if (formError || !form) {
            console.error('form-submission webhook: form not found', formError?.message);
            return res.json({ received: true, notified: false });
        }

        const notifyEmail = form.settings?.notifyEmail;
        if (!notifyEmail) {
            return res.json({ received: true, notified: false });
        }

        if (!mailTransporter) {
            console.warn('form-submission webhook: SMTP_HOST não configurado, pulando envio de e-mail.');
            return res.json({ received: true, notified: false });
        }

        const answers = submission.data || {};
        const schema = Array.isArray(form.schema) ? form.schema : [];
        const replyToField = schema.find(f => f.type === 'email' && answers[f.id]);

        const rowsHtml = schema
            .map(f => `<tr><td style="padding:6px 12px;font-weight:600;color:#334155;">${escapeHtml(f.label)}</td><td style="padding:6px 12px;color:#1e293b;">${formatAnswer(answers[f.id])}</td></tr>`)
            .join('');

        await mailTransporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: notifyEmail,
            replyTo: replyToField ? answers[replyToField.id] : undefined,
            subject: `Nova resposta: ${form.title || 'Formulário'}`,
            html: `
                <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
                    <h2 style="color:#1e293b;">Nova resposta recebida</h2>
                    <p style="color:#64748b;">Formulário: <strong>${escapeHtml(form.title || 'Sem título')}</strong></p>
                    <table style="width:100%; border-collapse:collapse; margin-top:16px;">${rowsHtml}</table>
                </div>
            `,
        });

        res.json({ received: true, notified: true });
    } catch (err) {
        console.error('form-submission webhook error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ===== ADMIN: USER PASSWORD MANAGEMENT =====
// The anon-key Supabase client used by the browser (src/lib/api.js) can only ever change
// the *currently signed-in* user's own password (auth.updateUser). Setting someone else's
// password requires the Admin API, which only works with the service role key — that key
// must never reach the browser, so this is the one place it's used for that purpose.
async function requireAdmin(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Não autenticado.' });

    try {
        const { data: { user }, error } = await supabase.auth.getUser(token);
        if (error || !user) return res.status(401).json({ error: 'Sessão inválida ou expirada.' });

        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('role, access_level')
            .eq('id', user.id)
            .single();

        if (profileError || !profile || (profile.role !== 'admin' && profile.access_level !== 'admin')) {
            return res.status(403).json({ error: 'Acesso restrito a administradores.' });
        }

        req.adminUser = user;
        next();
    } catch (err) {
        console.error('requireAdmin error:', err.message);
        res.status(500).json({ error: 'Erro ao verificar permissões.' });
    }
}

app.post('/api/admin/users/:id/password', requireAdmin, async (req, res) => {
    const { password } = req.body;
    if (!password || String(password).length < 6) {
        return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    try {
        const { error } = await supabase.auth.admin.updateUserById(req.params.id, { password });
        if (error) throw error;
        res.json({ success: true, message: 'Senha atualizada com sucesso.' });
    } catch (err) {
        console.error('Admin update password error:', err.message);
        res.status(500).json({ error: err.message || 'Erro ao atualizar a senha.' });
    }
});

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatAnswer(value) {
    if (value === null || value === undefined || value === '') return '<em>—</em>';
    if (Array.isArray(value)) return escapeHtml(value.join(', '));
    if (typeof value === 'object') return value.url ? `<a href="${escapeHtml(value.url)}">${escapeHtml(value.name || value.url)}</a>` : escapeHtml(JSON.stringify(value));
    return escapeHtml(value);
}

// ===== STATIC FILES (Frontend) =====
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath, STATIC_OPTS));

// Catch-all route to serve index.html for SPA (React Router)
app.use((req, res) => {
    // Check if it's an API route or if the file exists in dist
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });

    const indexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath, STATIC_OPTS, (err) => {
            if (err) console.error('Erro ao enviar index.html do SPA:', err.message);
        });
    } else {
        res.status(404).send('Frontend não encontrado. Execute "npm run build".');
    }
});

// Checagem de posts de blog agendados: a cada 30min, republica automaticamente o site de
// qualquer projeto que tenha um post "Publicado" cuja data de publicação já passou (ver
// server/utils/scheduledPublish.js). Roda uma vez pouco depois do boot (não precisa esperar
// os 30min iniciais) e depois na cadência normal.
const SCHEDULED_PUBLISH_INTERVAL_MS = 30 * 60 * 1000;
function runScheduledPublishCheck() {
    checkAndPublishScheduledPosts({ supabase, writePublishedFiles })
        .catch(err => console.error('[scheduled-publish] Erro inesperado no cron:', err.message));
}

app.listen(port, () => {
    console.log(`🚀 Publishing Server running on port ${port}`);
    console.log(`📁 PUBLIC_HTML_DIR = ${PUBLIC_HTML_DIR} (${process.env.PUBLIC_HTML_DIR ? 'via env var' : 'default, sem env var definida'})`);
    console.log(`📁 DOMAINS_BASE_DIR = ${DOMAINS_BASE_DIR || '(não definida — usando pasta compartilhada em clientes/)'}`);
    restoreAllPublishedSites().catch(err => console.error('Erro ao restaurar sites publicados:', err.message));
    setTimeout(runScheduledPublishCheck, 15000);
    setInterval(runScheduledPublishCheck, SCHEDULED_PUBLISH_INTERVAL_MS);
});

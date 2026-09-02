import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware, optionalAuth } from '../auth.js';

const router = Router();

// ===== HELPER =====
const genericCRUD = (table, projectField = 'project_id') => {
    const sub = Router();

    // GET (list)
    sub.get('/', async (req, res) => {
        const { project_id, status } = req.query;
        let sql = `SELECT * FROM ${table}`;
        const params = [];
        const conditions = [];

        if (project_id) { conditions.push(`${projectField} = ?`); params.push(project_id); }
        if (status) { conditions.push('status = ?'); params.push(status); }
        if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
        sql += ' ORDER BY created_at DESC';

        try {
            const [rows] = await pool.query(sql, params);
            res.json({ data: rows });
        } catch (err) { res.status(500).json({ error: err.message }); }
    });

    // GET (single)
    sub.get('/:id', async (req, res) => {
        try {
            const [rows] = await pool.query(`SELECT * FROM ${table} WHERE id = ?`, [req.params.id]);
            if (!rows.length) return res.status(404).json({ error: 'Não encontrado' });
            res.json({ data: rows[0] });
        } catch (err) { res.status(500).json({ error: err.message }); }
    });

    return sub;
};

// ===== STORE SETTINGS =====
router.get('/settings', authMiddleware, async (req, res) => {
    const { project_id } = req.query;
    try {
        const [rows] = await pool.query('SELECT * FROM store_settings WHERE project_id = ?', [project_id]);
        res.json({ data: rows[0] || null });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/settings', authMiddleware, async (req, res) => {
    const { project_id, currency, payment_providers, shipping_origin_cep, shipping_methods } = req.body;
    const id = uuidv4();
    try {
        await pool.query(
            'INSERT INTO store_settings (id, project_id, currency, payment_providers, shipping_origin_cep, shipping_methods) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE currency=VALUES(currency), payment_providers=VALUES(payment_providers), shipping_origin_cep=VALUES(shipping_origin_cep), shipping_methods=VALUES(shipping_methods)',
            [id, project_id, currency || 'BRL', JSON.stringify(payment_providers || {}), shipping_origin_cep || null, JSON.stringify(shipping_methods || [])]
        );
        const [rows] = await pool.query('SELECT * FROM store_settings WHERE project_id = ?', [project_id]);
        res.json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ===== CATEGORIES =====
router.get('/categories', optionalAuth, async (req, res) => {
    const { project_id } = req.query;
    try {
        const [rows] = await pool.query('SELECT * FROM categories WHERE project_id = ? ORDER BY name ASC', [project_id]);
        res.json({ data: rows });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/categories', authMiddleware, async (req, res) => {
    const { project_id, name, slug, parent_id, image_url } = req.body;
    const id = uuidv4();
    try {
        await pool.query('INSERT INTO categories (id, project_id, name, slug, parent_id, image_url) VALUES (?, ?, ?, ?, ?, ?)', [id, project_id, name, slug, parent_id || null, image_url || null]);
        const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.patch('/categories/:id', authMiddleware, async (req, res) => {
    const fields = []; const values = [];
    for (const key of ['name', 'slug', 'parent_id', 'image_url']) {
        if (req.body[key] !== undefined) { fields.push(`${key} = ?`); values.push(req.body[key]); }
    }
    if (!fields.length) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);
    try {
        await pool.query(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/categories/:id', authMiddleware, async (req, res) => {
    try { await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]); res.json({ message: 'ok' }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// ===== BRANDS =====
router.get('/brands', optionalAuth, async (req, res) => {
    const { project_id } = req.query;
    try {
        const [rows] = await pool.query('SELECT * FROM brands WHERE project_id = ? ORDER BY name ASC', [project_id]);
        res.json({ data: rows });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/brands', authMiddleware, async (req, res) => {
    const { project_id, name, slug, logo_url } = req.body;
    const id = uuidv4();
    try {
        await pool.query('INSERT INTO brands (id, project_id, name, slug, logo_url) VALUES (?, ?, ?, ?, ?)', [id, project_id, name, slug, logo_url || null]);
        const [rows] = await pool.query('SELECT * FROM brands WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.patch('/brands/:id', authMiddleware, async (req, res) => {
    const fields = []; const values = [];
    for (const key of ['name', 'slug', 'logo_url']) {
        if (req.body[key] !== undefined) { fields.push(`${key} = ?`); values.push(req.body[key]); }
    }
    if (!fields.length) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);
    try {
        await pool.query(`UPDATE brands SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM brands WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/brands/:id', authMiddleware, async (req, res) => {
    try { await pool.query('DELETE FROM brands WHERE id = ?', [req.params.id]); res.json({ message: 'ok' }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// ===== PRODUCTS =====
router.get('/products', optionalAuth, async (req, res) => {
    const { project_id, status, featured, category_id, brand_id } = req.query;
    let sql = 'SELECT * FROM products WHERE project_id = ?';
    const params = [project_id];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (featured) { sql += ' AND featured = ?'; params.push(featured === 'true'); }
    if (category_id) { sql += ' AND category_id = ?'; params.push(category_id); }
    if (brand_id) { sql += ' AND brand_id = ?'; params.push(brand_id); }
    sql += ' ORDER BY created_at DESC';
    try {
        const [rows] = await pool.query(sql, params);
        res.json({ data: rows });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/products/:id', optionalAuth, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        if (!rows.length) return res.status(404).json({ error: 'Produto não encontrado' });
        res.json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/products', authMiddleware, async (req, res) => {
    const b = req.body;
    const id = uuidv4();
    try {
        await pool.query(
            `INSERT INTO products (id, project_id, title, slug, description, short_description, price, promotional_price, cost_price, sku, barcode, stock_quantity, track_stock, weight_kg, dimensions, images, status, featured, category_id, brand_id, seo_title, seo_description, price_on_request)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            [id, b.project_id, b.title, b.slug, b.description || null, b.short_description || null, b.price || 0, b.promotional_price || null, b.cost_price || null, b.sku || null, b.barcode || null, b.stock_quantity || 0, b.track_stock !== false, b.weight_kg || null, JSON.stringify(b.dimensions || {}), JSON.stringify(b.images || []), b.status || 'draft', b.featured || false, b.category_id || null, b.brand_id || null, b.seo_title || null, b.seo_description || null, b.price_on_request || false]
        );
        const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.patch('/products/:id', authMiddleware, async (req, res) => {
    const fields = []; const values = [];
    const allowed = ['title', 'slug', 'description', 'short_description', 'price', 'promotional_price', 'cost_price', 'sku', 'barcode', 'stock_quantity', 'track_stock', 'weight_kg', 'dimensions', 'images', 'status', 'featured', 'category_id', 'brand_id', 'seo_title', 'seo_description', 'price_on_request'];
    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push((key === 'dimensions' || key === 'images') ? JSON.stringify(req.body[key]) : req.body[key]);
        }
    }
    if (!fields.length) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);
    try {
        await pool.query(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/products/:id', authMiddleware, async (req, res) => {
    try { await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]); res.json({ message: 'ok' }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// ===== PRODUCT VARIATIONS =====
router.get('/variations', optionalAuth, async (req, res) => {
    const { product_id } = req.query;
    try {
        const [rows] = await pool.query('SELECT * FROM product_variations WHERE product_id = ?', [product_id]);
        res.json({ data: rows });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/variations', authMiddleware, async (req, res) => {
    const b = req.body; const id = uuidv4();
    try {
        await pool.query('INSERT INTO product_variations (id, product_id, name, options, price, promotional_price, sku, stock_quantity, image_url) VALUES (?,?,?,?,?,?,?,?,?)',
            [id, b.product_id, b.name, JSON.stringify(b.options), b.price || null, b.promotional_price || null, b.sku || null, b.stock_quantity || 0, b.image_url || null]);
        const [rows] = await pool.query('SELECT * FROM product_variations WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/variations/:id', authMiddleware, async (req, res) => {
    try { await pool.query('DELETE FROM product_variations WHERE id = ?', [req.params.id]); res.json({ message: 'ok' }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// ===== CUSTOMERS =====
router.get('/customers', authMiddleware, async (req, res) => {
    const { project_id } = req.query;
    try {
        const [rows] = await pool.query('SELECT * FROM customers WHERE project_id = ? ORDER BY created_at DESC', [project_id]);
        res.json({ data: rows });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/customers', async (req, res) => {
    const b = req.body; const id = uuidv4();
    try {
        await pool.query('INSERT INTO customers (id, project_id, full_name, email, phone, document, addresses) VALUES (?,?,?,?,?,?,?)',
            [id, b.project_id, b.full_name, b.email, b.phone || null, b.document || null, JSON.stringify(b.addresses || [])]);
        const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.patch('/customers/:id', authMiddleware, async (req, res) => {
    const fields = []; const values = [];
    for (const key of ['full_name', 'email', 'phone', 'document', 'addresses', 'password_hash']) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push(key === 'addresses' ? JSON.stringify(req.body[key]) : req.body[key]);
        }
    }
    if (!fields.length) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);
    try {
        await pool.query(`UPDATE customers SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/customers/:id', authMiddleware, async (req, res) => {
    try { await pool.query('DELETE FROM customers WHERE id = ?', [req.params.id]); res.json({ message: 'ok' }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// ===== ORDERS =====
router.get('/orders', authMiddleware, async (req, res) => {
    const { project_id } = req.query;
    try {
        const [rows] = await pool.query('SELECT * FROM orders WHERE project_id = ? ORDER BY created_at DESC', [project_id]);
        res.json({ data: rows });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/orders/:id', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
        if (!rows.length) return res.status(404).json({ error: 'Pedido não encontrado' });
        // Also fetch items
        const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
        res.json({ data: { ...rows[0], items } });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/orders', async (req, res) => {
    const b = req.body; const id = uuidv4();
    try {
        await pool.query(
            `INSERT INTO orders (id, project_id, customer_id, customer_name, customer_email, status, payment_status, fulfillment_status, total, subtotal, shipping_cost, discount, payment_method, shipping_method, shipping_address, billing_address, notes)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            [id, b.project_id, b.customer_id || null, b.customer_name || null, b.customer_email || null, b.status || 'pending', b.payment_status || 'unpaid', b.fulfillment_status || 'unfulfilled', b.total, b.subtotal, b.shipping_cost || 0, b.discount || 0, b.payment_method || null, b.shipping_method || null, JSON.stringify(b.shipping_address || null), JSON.stringify(b.billing_address || null), b.notes || null]
        );

        // Insert items
        if (b.items && b.items.length) {
            for (const item of b.items) {
                const itemId = uuidv4();
                await pool.query(
                    'INSERT INTO order_items (id, order_id, product_id, variation_id, title, sku, quantity, unit_price, total_price) VALUES (?,?,?,?,?,?,?,?,?)',
                    [itemId, id, item.product_id || null, item.variation_id || null, item.title, item.sku || null, item.quantity, item.unit_price, item.total_price]
                );
            }
        }

        const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.patch('/orders/:id', authMiddleware, async (req, res) => {
    const fields = []; const values = [];
    for (const key of ['status', 'payment_status', 'fulfillment_status', 'tracking_code', 'notes']) {
        if (req.body[key] !== undefined) { fields.push(`${key} = ?`); values.push(req.body[key]); }
    }
    if (!fields.length) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);
    try {
        await pool.query(`UPDATE orders SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ===== COUPONS =====
router.get('/coupons', authMiddleware, async (req, res) => {
    const { project_id } = req.query;
    try {
        const [rows] = await pool.query('SELECT * FROM coupons WHERE project_id = ? ORDER BY created_at DESC', [project_id]);
        res.json({ data: rows });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/coupons', authMiddleware, async (req, res) => {
    const b = req.body; const id = uuidv4();
    try {
        await pool.query('INSERT INTO coupons (id, project_id, code, discount_type, discount_value, min_purchase, max_uses, is_active, expires_at) VALUES (?,?,?,?,?,?,?,?,?)',
            [id, b.project_id, b.code, b.discount_type || 'percentage', b.discount_value || 0, b.min_purchase || 0, b.max_uses || null, b.is_active !== false, b.expires_at || null]);
        const [rows] = await pool.query('SELECT * FROM coupons WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.patch('/coupons/:id', authMiddleware, async (req, res) => {
    const fields = []; const values = [];
    for (const key of ['code', 'discount_type', 'discount_value', 'min_purchase', 'max_uses', 'used_count', 'is_active', 'expires_at']) {
        if (req.body[key] !== undefined) { fields.push(`${key} = ?`); values.push(req.body[key]); }
    }
    if (!fields.length) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);
    try {
        await pool.query(`UPDATE coupons SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM coupons WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/coupons/:id', authMiddleware, async (req, res) => {
    try { await pool.query('DELETE FROM coupons WHERE id = ?', [req.params.id]); res.json({ message: 'ok' }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;

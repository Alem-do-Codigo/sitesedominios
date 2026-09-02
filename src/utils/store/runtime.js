// Vitrine/loja: motor de execução publicado (carrinho, checkout, login de cliente,
// busca com sugestões, catálogo com filtros). Extraído de componentRenderers.js para
// isolar o módulo de loja do gerador genérico de seções — nenhuma mudança de comportamento.

// Shared cart + checkout runtime for the published static site — injected once per page
// (see htmlGenerator.js) whenever the project has products. There is no React/Supabase-JS
// runtime on the published site, so this is a
// self-contained vanilla-JS cart (localStorage) + checkout overlay that writes
// customers/orders/order_items straight to the Supabase REST API, then either shows the
// store's Pix key (manual confirmation) or redirects to Stripe Checkout via the
// /api/store/create-checkout-session endpoint added in server/index.js.
export const renderStoreCartRuntime = (context = {}) => {
    const projectId = context.projectId || '';
    const supabaseUrl = context.supabaseUrl || '';
    const supabaseAnonKey = context.supabaseAnonKey || '';
    const apiBaseUrl = context.storeApiBaseUrl || '';
    const storeSettings = context.storeSettings || {};
    const providers = storeSettings.payment_providers || {};
    const pixEnabled = !!providers.pix?.enabled;
    const stripeEnabled = !!providers.stripe?.enabled;
    const pixKey = providers.pix?.key || '';
    // Store mode is a per-store choice (see store_settings.store_mode): 'loja' sells
    // directly via this cart/checkout runtime, 'vitrine' only redirects to marketplace
    // links. Baked in here (like pixEnabled/stripeEnabled above) since the published
    // site has no way to read it live without an extra request on every page load.
    const isLojaMode = (storeSettings.store_mode || 'vitrine') === 'loja';
    // Whether a "single_product" template exists for this project — if not, there's no
    // product-detail page to link to, so cards stay non-clickable (same as before).
    const hasProductTemplate = !!context.hasProductTemplate;

    return `
        <div id="bkx-cart-fab" style="position:fixed; bottom:24px; right:24px; z-index:9990; width:56px; height:56px; border-radius:50%; background:#1e293b; color:#fff; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 8px 20px rgba(0,0,0,0.25); font-size:22px;">
            🛒
            <span id="bkx-cart-count" style="display:none; position:absolute; top:-4px; right:-4px; background:#ef4444; color:#fff; font-size:11px; font-weight:700; min-width:20px; height:20px; border-radius:10px; align-items:center; justify-content:center; padding:0 5px;">0</span>
        </div>

        <div id="bkx-cart-overlay" style="position:fixed; inset:0; z-index:999995; background:rgba(0,0,0,0.5); opacity:0; pointer-events:none; transition:opacity 0.25s ease;"></div>

        <div id="bkx-cart-drawer" style="display:flex; position:fixed; top:0; right:0; bottom:0; width:100%; max-width:400px; background:#fff; z-index:999996; box-shadow:-8px 0 24px rgba(0,0,0,0.15); flex-direction:column; font-family:inherit; transform:translateX(100%); transition:transform 0.3s ease;">
            <div style="padding:18px 20px; border-bottom:1px solid #f1f5f9; display:flex; align-items:center; justify-content:space-between; background:#fff;">
                <h3 style="margin:0; font-size:16px; font-weight:800; color:#1e293b; display:flex; align-items:center; gap:8px;">
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#1e293b" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                    Sua Cesta
                </h3>
                <button id="bkx-cart-close" style="background:#f8fafc; border:none; width:30px; height:30px; border-radius:50%; font-size:17px; cursor:pointer; color:#64748b; display:flex; align-items:center; justify-content:center; line-height:1;">&times;</button>
            </div>
            <div id="bkx-cart-items" style="flex:1; overflow-y:auto; padding:16px; background:#f8fafc;"></div>
            <div id="bkx-cart-footer" style="display:none; padding:18px 20px 20px; border-top:1px solid #f1f5f9; background:#fff;">
                <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:14px;">
                    <span style="font-size:14px; font-weight:600; color:#475569;">Total</span>
                    <span id="bkx-cart-total" style="font-size:21px; font-weight:800; color:#0f172a;">R$ 0,00</span>
                </div>
                <button id="bkx-cart-checkout-btn" style="width:100%; padding:14px; background:#16a34a; color:#fff; border:none; border-radius:8px; font-weight:700; cursor:pointer; font-size:15px; box-shadow:0 4px 12px rgba(22,163,74,0.25);">Finalizar Compra</button>
                <button id="bkx-cart-continue-btn" type="button" style="width:100%; padding:12px; background:none; color:#64748b; border:none; font-weight:600; cursor:pointer; font-size:13px; margin-top:6px;">Continuar Comprando</button>
            </div>
        </div>

        <div id="bkx-checkout-overlay" style="display:none; position:fixed; inset:0; z-index:9993; background:rgba(0,0,0,0.6); align-items:center; justify-content:center; padding:16px; overflow-y:auto;">
            <div style="background:#fff; border-radius:12px; max-width:480px; width:100%; padding:24px; box-sizing:border-box; margin:auto; position:relative;">
                <button id="bkx-checkout-close" style="position:absolute; top:12px; right:12px; background:none; border:none; font-size:20px; cursor:pointer; color:#94a3b8;">&times;</button>
                <h3 style="margin:0 0 16px; font-size:18px; font-weight:700; color:#1e293b;">Finalizar Pedido</h3>
                <form id="bkx-checkout-form" style="display:flex; flex-direction:column; gap:10px;">
                    <input required type="text" name="fullName" placeholder="Nome completo" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                    <div style="display:flex; gap:10px;">
                        <input required type="email" name="email" placeholder="Email" style="flex:1; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <input type="tel" name="phone" placeholder="Telefone" style="flex:1; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                    </div>
                    <input type="text" name="document" placeholder="CPF" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                    <div style="display:flex; gap:10px;">
                        <input required type="text" name="cep" placeholder="CEP" style="width:35%; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <div id="bkx-cep-result" style="flex:1; font-size:12px; color:#64748b; align-self:center;"></div>
                    </div>
                    <div style="display:flex; gap:10px;">
                        <input required type="text" name="street" placeholder="Rua" style="flex:2; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <input required type="text" name="number" placeholder="Número" style="flex:1; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                    </div>
                    <div style="display:flex; gap:10px;">
                        <input type="text" name="complement" placeholder="Complemento" style="flex:1; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <input type="text" name="district" placeholder="Bairro" style="flex:1; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                    </div>
                    <div style="display:flex; gap:10px;">
                        <input required type="text" name="city" placeholder="Cidade" style="flex:2; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <input required type="text" name="state" placeholder="UF" maxlength="2" style="flex:1; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                    </div>

                    ${(pixEnabled || stripeEnabled) ? `
                    <div style="display:flex; gap:10px; margin-top:6px;">
                        ${pixEnabled ? '<label style="flex:1; border:1px solid #cbd5e1; border-radius:8px; padding:10px; text-align:center; cursor:pointer; font-size:13px; font-weight:600;"><input type="radio" name="paymentMethod" value="pix" checked style="margin-right:6px;" />Pix</label>' : ''}
                        ${stripeEnabled ? '<label style="flex:1; border:1px solid #cbd5e1; border-radius:8px; padding:10px; text-align:center; cursor:pointer; font-size:13px; font-weight:600;"><input type="radio" name="paymentMethod" value="stripe" ' + (!pixEnabled ? 'checked' : '') + ' style="margin-right:6px;" />Cartão</label>' : ''}
                    </div>` : '<p style="font-size:13px; color:#ef4444; margin:4px 0;">Esta loja ainda não configurou uma forma de pagamento.</p>'}

                    <p id="bkx-checkout-error" style="display:none; color:#ef4444; font-size:13px; margin:4px 0 0;"></p>
                    <button type="submit" id="bkx-checkout-submit" style="margin-top:8px; width:100%; padding:14px; background:#16a34a; color:#fff; border:none; border-radius:8px; font-weight:700; cursor:pointer; font-size:15px;" ${(!pixEnabled && !stripeEnabled) ? 'disabled' : ''}>Confirmar Pedido</button>
                </form>
                <div id="bkx-checkout-success" style="display:none; text-align:center; padding:20px 0;">
                    <div style="width:56px; height:56px; border-radius:50%; background:#dcfce7; color:#16a34a; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:28px;">&#10003;</div>
                    <h3 style="font-size:18px; font-weight:700; color:#1e293b; margin:0 0 8px;">Pedido registrado!</h3>
                    <p id="bkx-checkout-success-msg" style="color:#64748b; font-size:14px; margin:0;"></p>
                </div>
            </div>
        </div>

        <div id="bkx-payment-banner" style="display:none; position:fixed; top:16px; left:50%; transform:translateX(-50%); z-index:9994; padding:14px 20px; border-radius:8px; font-size:14px; font-weight:600; box-shadow:0 8px 20px rgba(0,0,0,0.15); max-width:90vw; text-align:center;"></div>

        <div id="bkx-account-overlay" style="display:none; position:fixed; inset:0; z-index:9993; background:rgba(0,0,0,0.6); align-items:center; justify-content:center; padding:16px; overflow-y:auto;">
            <div style="background:#fff; border-radius:12px; max-width:420px; width:100%; padding:24px; box-sizing:border-box; margin:auto; position:relative;">
                <button id="bkx-account-close" style="position:absolute; top:12px; right:12px; background:none; border:none; font-size:20px; cursor:pointer; color:#94a3b8;">&times;</button>

                <div id="bkx-account-guest">
                    <div style="display:flex; gap:0; margin-bottom:20px; border-bottom:1px solid #f1f5f9;">
                        <button type="button" data-bkx-tab="login" style="flex:1; padding:10px; background:none; border:none; border-bottom:2px solid #1e293b; font-weight:700; cursor:pointer; font-size:14px;">Entrar</button>
                        <button type="button" data-bkx-tab="register" style="flex:1; padding:10px; background:none; border:none; border-bottom:2px solid transparent; color:#94a3b8; font-weight:700; cursor:pointer; font-size:14px;">Cadastrar</button>
                    </div>

                    <form id="bkx-login-form" style="display:flex; flex-direction:column; gap:10px;">
                        <input required type="email" name="email" placeholder="Email" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <input required type="password" name="password" placeholder="Senha" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <p id="bkx-login-error" style="display:none; color:#ef4444; font-size:13px; margin:0;"></p>
                        <button type="submit" style="margin-top:4px; width:100%; padding:12px; background:#1e293b; color:#fff; border:none; border-radius:8px; font-weight:700; cursor:pointer; font-size:14px;">Entrar</button>
                    </form>

                    <form id="bkx-register-form" style="display:none; flex-direction:column; gap:10px;">
                        <input required type="text" name="fullName" placeholder="Nome completo" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <input required type="email" name="email" placeholder="Email" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <input type="tel" name="phone" placeholder="Telefone" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <input required type="password" name="password" placeholder="Senha (mín. 6 caracteres)" minlength="6" style="padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                        <p id="bkx-register-error" style="display:none; color:#ef4444; font-size:13px; margin:0;"></p>
                        <button type="submit" style="margin-top:4px; width:100%; padding:12px; background:#1e293b; color:#fff; border:none; border-radius:8px; font-weight:700; cursor:pointer; font-size:14px;">Criar Conta</button>
                    </form>
                </div>

                <div id="bkx-account-loggedin" style="display:none;">
                    <h3 id="bkx-account-name" style="margin:0 0 4px; font-size:17px; font-weight:700; color:#1e293b;"></h3>
                    <p id="bkx-account-email" style="margin:0 0 16px; font-size:13px; color:#64748b;"></p>
                    <div id="bkx-account-orders" style="max-height:280px; overflow-y:auto; margin-bottom:16px;"></div>
                    <button id="bkx-account-logout" type="button" style="width:100%; padding:12px; background:#fff; color:#ef4444; border:1px solid #fee2e2; border-radius:8px; font-weight:700; cursor:pointer; font-size:14px;">Sair</button>
                </div>
            </div>
        </div>

        <div id="bkx-cep-check-overlay" style="display:none; position:fixed; inset:0; z-index:9993; background:rgba(0,0,0,0.6); align-items:center; justify-content:center; padding:16px; overflow-y:auto;">
            <div style="background:#fff; border-radius:12px; max-width:400px; width:100%; padding:24px; box-sizing:border-box; margin:auto; position:relative;">
                <button id="bkx-cep-check-close" style="position:absolute; top:12px; right:12px; background:none; border:none; font-size:20px; cursor:pointer; color:#94a3b8;">&times;</button>
                <h3 style="margin:0 0 6px; font-size:18px; font-weight:700; color:#1e293b;">Consultar Área de Entrega</h3>
                <p style="margin:0 0 16px; font-size:13px; color:#64748b;">Digite seu CEP para saber se entregamos na sua região.</p>
                <form id="bkx-cep-check-form" style="display:flex; gap:8px;">
                    <input required type="text" id="bkx-cep-check-input" placeholder="00000-000" maxlength="9" style="flex:1; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
                    <button type="submit" id="bkx-cep-check-submit" style="padding:10px 18px; background:#1e293b; color:#fff; border:none; border-radius:8px; font-weight:700; cursor:pointer; font-size:14px; white-space:nowrap;">Verificar</button>
                </form>
                <div id="bkx-cep-check-result" style="display:none; margin-top:14px; padding:12px; border-radius:8px; font-size:13px; font-weight:600;"></div>
            </div>
        </div>

        <script>
        (function(){
            var projectId = ${JSON.stringify(projectId)};
            var supabaseUrl = ${JSON.stringify(supabaseUrl)};
            var supabaseAnonKey = ${JSON.stringify(supabaseAnonKey)};
            var apiBaseUrl = ${JSON.stringify(apiBaseUrl)};
            var pixKey = ${JSON.stringify(pixKey)};
            var cartKey = 'bkx_cart_' + projectId;

            function formatMoney(v) {
                return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
            }
            function loadCart() {
                try { return JSON.parse(localStorage.getItem(cartKey) || '[]'); } catch (e) { return []; }
            }
            function saveCart(cart) {
                localStorage.setItem(cartKey, JSON.stringify(cart));
            }

            var fab = document.getElementById('bkx-cart-fab');
            var countBadge = document.getElementById('bkx-cart-count');
            var overlay = document.getElementById('bkx-cart-overlay');
            var drawer = document.getElementById('bkx-cart-drawer');
            var itemsEl = document.getElementById('bkx-cart-items');
            var footerEl = document.getElementById('bkx-cart-footer');
            var totalEl = document.getElementById('bkx-cart-total');
            var closeBtn = document.getElementById('bkx-cart-close');
            var continueBtn = document.getElementById('bkx-cart-continue-btn');
            var checkoutBtn = document.getElementById('bkx-cart-checkout-btn');
            var checkoutOverlay = document.getElementById('bkx-checkout-overlay');
            var checkoutClose = document.getElementById('bkx-checkout-close');
            var checkoutForm = document.getElementById('bkx-checkout-form');
            var checkoutError = document.getElementById('bkx-checkout-error');
            var checkoutSubmit = document.getElementById('bkx-checkout-submit');
            var checkoutSuccess = document.getElementById('bkx-checkout-success');
            var checkoutSuccessMsg = document.getElementById('bkx-checkout-success-msg');
            var cepResult = document.getElementById('bkx-cep-result');
            var banner = document.getElementById('bkx-payment-banner');

            var accountOverlay = document.getElementById('bkx-account-overlay');
            var accountClose = document.getElementById('bkx-account-close');
            var accountGuest = document.getElementById('bkx-account-guest');
            var accountLoggedIn = document.getElementById('bkx-account-loggedin');
            var accountName = document.getElementById('bkx-account-name');
            var accountEmail = document.getElementById('bkx-account-email');
            var accountOrders = document.getElementById('bkx-account-orders');
            var accountLogout = document.getElementById('bkx-account-logout');
            var loginForm = document.getElementById('bkx-login-form');
            var loginError = document.getElementById('bkx-login-error');
            var registerForm = document.getElementById('bkx-register-form');
            var registerError = document.getElementById('bkx-register-error');
            var customerKey = 'bkx_customer_' + projectId;

            var cepCheckOverlay = document.getElementById('bkx-cep-check-overlay');
            var cepCheckClose = document.getElementById('bkx-cep-check-close');
            var cepCheckForm = document.getElementById('bkx-cep-check-form');
            var cepCheckInput = document.getElementById('bkx-cep-check-input');
            var cepCheckSubmit = document.getElementById('bkx-cep-check-submit');
            var cepCheckResult = document.getElementById('bkx-cep-check-result');

            function loadCustomerSession() {
                try { return JSON.parse(localStorage.getItem(customerKey) || 'null'); } catch (e) { return null; }
            }
            function saveCustomerSession(session) {
                if (session) localStorage.setItem(customerKey, JSON.stringify(session));
                else localStorage.removeItem(customerKey);
                document.dispatchEvent(new CustomEvent('bkx:customer-changed', { detail: session }));
            }
            window.bkxGetCustomerSession = loadCustomerSession;

            function renderCart() {
                var cart = loadCart();
                var count = cart.reduce(function(sum, i){ return sum + i.qty; }, 0);
                if (count > 0) { countBadge.style.display = 'flex'; countBadge.textContent = count; }
                else { countBadge.style.display = 'none'; }

                // The floating cart button (#bkx-cart-count, above) is only ever one-per-page,
                // but a store_header's own cart icon uses a data-attribute (data-store-cart-count)
                // instead — update every match, in case it's ever more than one.
                Array.prototype.forEach.call(document.querySelectorAll('[data-store-cart-count]'), function(el){
                    if (count > 0) { el.style.display = 'flex'; el.textContent = count; }
                    else { el.style.display = 'none'; }
                });

                if (cart.length === 0) {
                    itemsEl.innerHTML = '' +
                        '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; padding:40px 20px; text-align:center;">' +
                            '<div style="width:64px; height:64px; border-radius:50%; background:#eef2f7; display:flex; align-items:center; justify-content:center; margin-bottom:16px; color:#94a3b8;">' +
                                '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>' +
                            '</div>' +
                            '<p style="margin:0 0 4px; font-size:14px; font-weight:700; color:#475569;">Sua cesta está vazia</p>' +
                            '<p style="margin:0; font-size:13px; color:#94a3b8;">Adicione produtos para continuar.</p>' +
                        '</div>';
                    footerEl.style.display = 'none';
                    return;
                }

                var trashIconSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>';

                var subtotal = 0;
                itemsEl.innerHTML = cart.map(function(item){
                    subtotal += item.price * item.qty;
                    var img = item.image ? '<img src="' + item.image + '" style="width:100%; height:100%; object-fit:cover;" />' : '';
                    return '' +
                        '<div style="display:flex; gap:12px; padding:12px; margin-bottom:10px; background:#fff; border:1px solid #f1f5f9; border-radius:10px; box-shadow:0 1px 2px rgba(15,23,42,0.03);">' +
                            '<div style="width:64px; height:64px; border-radius:8px; overflow:hidden; background:#f8fafc; flex-shrink:0;">' + img + '</div>' +
                            '<div style="flex:1; min-width:0; display:flex; flex-direction:column;">' +
                                '<div style="display:flex; justify-content:space-between; gap:8px;">' +
                                    '<p style="margin:0; font-size:13px; font-weight:600; color:#1e293b; line-height:1.4; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">' + item.title + '</p>' +
                                    '<button data-bkx-remove="' + item.id + '" title="Remover" style="background:none; border:none; color:#cbd5e1; cursor:pointer; padding:2px; flex-shrink:0; display:flex;">' + trashIconSvg + '</button>' +
                                '</div>' +
                                '<div style="display:flex; align-items:center; justify-content:space-between; margin-top:auto; padding-top:8px;">' +
                                    '<div style="display:flex; align-items:center; border:1px solid #e2e8f0; border-radius:6px; overflow:hidden;">' +
                                        '<button data-bkx-qty="-1" data-bkx-id="' + item.id + '" style="width:24px; height:24px; border:none; background:#f8fafc; cursor:pointer; font-size:14px; color:#475569; line-height:1;">−</button>' +
                                        '<span style="width:26px; text-align:center; font-size:13px; font-weight:700; color:#1e293b;">' + item.qty + '</span>' +
                                        '<button data-bkx-qty="1" data-bkx-id="' + item.id + '" style="width:24px; height:24px; border:none; background:#f8fafc; cursor:pointer; font-size:14px; color:#475569; line-height:1;">+</button>' +
                                    '</div>' +
                                    '<p style="margin:0; font-size:14px; font-weight:800; color:#0f172a;">' + formatMoney(item.price * item.qty) + '</p>' +
                                '</div>' +
                            '</div>' +
                        '</div>';
                }).join('');
                totalEl.textContent = formatMoney(subtotal);
                footerEl.style.display = 'block';
            }

            function addToCart(product) {
                var cart = loadCart();
                var existing = cart.filter(function(i){ return i.id === product.id; })[0];
                if (existing) { existing.qty += 1; }
                else { cart.push({ id: product.id, title: product.title, price: product.price, image: product.image, qty: 1 }); }
                saveCart(cart);
                renderCart();
                openDrawer();
            }

            function openDrawer() { overlay.style.opacity = '1'; overlay.style.pointerEvents = 'auto'; drawer.style.transform = 'translateX(0)'; }
            function closeDrawer() { overlay.style.opacity = '0'; overlay.style.pointerEvents = 'none'; drawer.style.transform = 'translateX(100%)'; }

            // Adding to cart opens the drawer already (see addToCart below), but that alone
            // can feel instant/invisible — this gives the clicked button its own brief
            // "added" confirmation so the click always feels acknowledged.
            function flashAddedFeedback(btn) {
                if (btn.getAttribute('data-bkx-flashing') === '1') return;
                btn.setAttribute('data-bkx-flashing', '1');
                var originalHtml = btn.innerHTML;
                btn.innerHTML = '&#10003; Adicionado!';
                btn.style.transition = 'transform 0.15s ease';
                btn.style.transform = 'scale(0.96)';
                setTimeout(function(){ btn.style.transform = 'scale(1)'; }, 150);
                setTimeout(function(){
                    btn.innerHTML = originalHtml;
                    btn.removeAttribute('data-bkx-flashing');
                }, 1100);
            }

            fab.addEventListener('click', function(){ renderCart(); openDrawer(); });
            overlay.addEventListener('click', closeDrawer);
            closeBtn.addEventListener('click', closeDrawer);
            continueBtn.addEventListener('click', closeDrawer);

            itemsEl.addEventListener('click', function(e){
                var qtyBtn = e.target.closest('[data-bkx-qty]');
                var removeBtn = e.target.closest('[data-bkx-remove]');
                if (qtyBtn) {
                    var id = qtyBtn.getAttribute('data-bkx-id');
                    var delta = parseInt(qtyBtn.getAttribute('data-bkx-qty'), 10);
                    var cart = loadCart();
                    var item = cart.filter(function(i){ return i.id === id; })[0];
                    if (item) {
                        item.qty += delta;
                        if (item.qty < 1) cart = cart.filter(function(i){ return i.id !== id; });
                        saveCart(cart);
                        renderCart();
                    }
                } else if (removeBtn) {
                    var rid = removeBtn.getAttribute('data-bkx-remove');
                    saveCart(loadCart().filter(function(i){ return i.id !== rid; }));
                    renderCart();
                }
            });

            document.addEventListener('click', function(e){
                var addBtn = e.target.closest('[data-store-add]');
                if (addBtn) {
                    addToCart({
                        id: addBtn.getAttribute('data-product-id'),
                        title: addBtn.getAttribute('data-product-title'),
                        price: parseFloat(addBtn.getAttribute('data-product-price')) || 0,
                        image: addBtn.getAttribute('data-product-image') || ''
                    });
                    flashAddedFeedback(addBtn);
                    return;
                }

                var cartOpenBtn = e.target.closest('[data-store-cart-open]');
                if (cartOpenBtn) { renderCart(); openDrawer(); return; }

                var catToggle = e.target.closest('[data-store-categories-toggle]');
                if (catToggle) {
                    var list = catToggle.parentElement.querySelector('[data-store-categories-list]');
                    if (list) list.style.display = list.style.display === 'block' ? 'none' : 'block';
                    return;
                }

                // Clicking anywhere else closes any open categories dropdown.
                Array.prototype.forEach.call(document.querySelectorAll('[data-store-categories-list]'), function(list){
                    if (!list.contains(e.target) && !list.previousElementSibling?.contains(e.target)) list.style.display = 'none';
                });
            });

            // ── Header: busca ────────────────────────────────────────────
            Array.prototype.forEach.call(document.querySelectorAll('[data-store-search-form]'), function(form){
                form.addEventListener('submit', function(e){
                    e.preventDefault();
                    var term = form.querySelector('input[name="q"]').value.trim();
                    if (!term) return;
                    var page = form.getAttribute('data-store-page') || 'loja';
                    window.location.href = page + '.html?busca=' + encodeURIComponent(term);
                });

                // ── Sugestões ao vivo enquanto o cliente digita ──
                var searchInput = form.querySelector('input[name="q"]');
                var resultsEl = form.querySelector('[data-store-search-results]');
                if (!searchInput || !resultsEl) return;

                var searchDebounce = null;
                var searchSeq = 0;
                searchInput.addEventListener('input', function(){
                    var term = searchInput.value.trim();
                    clearTimeout(searchDebounce);
                    if (!term) { resultsEl.style.display = 'none'; resultsEl.innerHTML = ''; return; }
                    searchDebounce = setTimeout(function(){
                        var seq = ++searchSeq;
                        var page = form.getAttribute('data-store-page') || 'loja';
                        supaFetch('products?project_id=eq.' + projectId + '&status=eq.active&title=ilike.*' + encodeURIComponent(term) + '*&select=id,title,slug,images,price,promotional_price&limit=6', { method: 'GET' })
                            .then(function(products){
                                if (seq !== searchSeq) return; // resposta de uma digitação anterior, já ultrapassada
                                if (!products || products.length === 0) {
                                    resultsEl.innerHTML = '<div style="padding:14px; font-size:13px; color:#94a3b8; text-align:center;">Nenhum produto encontrado.</div>';
                                    resultsEl.style.display = 'block';
                                    return;
                                }
                                var itemsHtml = products.map(function(p){
                                    var img = (p.images || [])[0] || '';
                                    var hasPromo = p.promotional_price > 0;
                                    var price = hasPromo ? p.promotional_price : p.price;
                                    var titleSafe = (p.title || '').replace(/"/g, '&quot;');
                                    var href = (hasProductTemplate && p.slug) ? (p.slug + '.html') : (page + '.html?busca=' + encodeURIComponent(p.title || ''));
                                    return '<a href="' + href + '" style="display:flex; align-items:center; gap:10px; padding:10px 12px; text-decoration:none; border-bottom:1px solid #f1f5f9;">' +
                                        '<div style="width:40px; height:40px; border-radius:6px; background:#f8fafc; overflow:hidden; flex-shrink:0;">' +
                                        (img ? '<img src="' + img + '" style="width:100%; height:100%; object-fit:cover;" />' : '') +
                                        '</div>' +
                                        '<div style="flex:1; min-width:0;">' +
                                            '<div style="font-size:13px; font-weight:600; color:#1e293b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + titleSafe + '</div>' +
                                            '<div style="font-size:12px; font-weight:700; color:#1e293b;">' + formatMoney(price) + '</div>' +
                                        '</div>' +
                                    '</a>';
                                }).join('');
                                var seeAllHtml = '<a href="' + page + '.html?busca=' + encodeURIComponent(term) + '" style="display:block; padding:10px 12px; text-align:center; font-size:12px; font-weight:700; color:#1e293b; text-decoration:none;">Ver todos os resultados para &quot;' + term.replace(/"/g, '&quot;') + '&quot;</a>';
                                resultsEl.innerHTML = itemsHtml + seeAllHtml;
                                resultsEl.style.display = 'block';
                            })
                            .catch(function(){ resultsEl.style.display = 'none'; });
                    }, 300);
                });

                searchInput.addEventListener('focus', function(){
                    if (resultsEl.innerHTML && searchInput.value.trim()) resultsEl.style.display = 'block';
                });

                document.addEventListener('click', function(e){
                    if (!form.contains(e.target)) resultsEl.style.display = 'none';
                });
            });

            // ── Header: categorias (busca ao vivo, sempre em dia com os produtos) ──
            Array.prototype.forEach.call(document.querySelectorAll('[data-store-categories]'), function(container){
                var page = container.getAttribute('data-store-page') || 'loja';
                var list = container.querySelector('[data-store-categories-list]');
                if (!list) return;
                supaFetch('categories?project_id=eq.' + projectId + '&select=id,name&order=name.asc', { method: 'GET' })
                    .then(function(categories){
                        if (!categories || categories.length === 0) {
                            list.innerHTML = '<div style="padding:8px 14px; font-size:13px; color:#94a3b8;">Nenhuma categoria</div>';
                            return;
                        }
                        list.innerHTML = categories.map(function(c){
                            return '<a href="' + page + '.html?categoria=' + c.id + '" style="display:block; padding:8px 14px; font-size:13px; color:#1e293b; text-decoration:none;">' + c.name + '</a>';
                        }).join('');
                    })
                    .catch(function(){ list.innerHTML = ''; });
            });

            // ── Header: rótulo Entrar / nome do cliente ──────────────────
            function syncAccountLabels() {
                var session = loadCustomerSession();
                var labels = document.querySelectorAll('[data-store-account-label]');
                Array.prototype.forEach.call(labels, function(el){
                    el.textContent = (session && session.customer) ? session.customer.full_name.split(' ')[0] : 'Cadastrar ou Entrar';
                });

                // "Verificar CEP" only makes sense for visitors who haven't logged in yet —
                // a logged-in customer's delivery address (and its CEP) is already known.
                var cepCheckBtns = document.querySelectorAll('[data-store-cep-check]');
                Array.prototype.forEach.call(cepCheckBtns, function(el){
                    el.style.display = (session && session.customer) ? 'none' : 'flex';
                });
            }
            document.addEventListener('bkx:customer-changed', syncAccountLabels);
            syncAccountLabels();

            // A store_header on the page already shows its own cart icon — no need for the
            // floating action button too. Pages with only a product grid (no header) keep it.
            if (document.querySelector('[data-store-cart-open]')) {
                fab.style.display = 'none';
            }

            checkoutBtn.addEventListener('click', function(){
                closeDrawer();
                checkoutSuccess.style.display = 'none';
                checkoutForm.style.display = 'flex';
                checkoutError.style.display = 'none';
                checkoutOverlay.style.display = 'flex';

                var session = loadCustomerSession();
                if (session && session.customer) {
                    checkoutForm.querySelector('input[name="fullName"]').value = session.customer.full_name || '';
                    checkoutForm.querySelector('input[name="email"]').value = session.customer.email || '';
                    checkoutForm.querySelector('input[name="phone"]').value = session.customer.phone || '';
                    checkoutForm.querySelector('input[name="document"]').value = session.customer.document || '';
                    var savedAddress = (session.customer.addresses || [])[0];
                    if (savedAddress) {
                        checkoutForm.querySelector('input[name="cep"]').value = savedAddress.cep || '';
                        checkoutForm.querySelector('input[name="street"]').value = savedAddress.street || '';
                        checkoutForm.querySelector('input[name="number"]').value = savedAddress.number || '';
                        checkoutForm.querySelector('input[name="complement"]').value = savedAddress.complement || '';
                        checkoutForm.querySelector('input[name="district"]').value = savedAddress.district || '';
                        checkoutForm.querySelector('input[name="city"]').value = savedAddress.city || '';
                        checkoutForm.querySelector('input[name="state"]').value = savedAddress.state || '';
                    }
                }
            });
            checkoutClose.addEventListener('click', function(){ checkoutOverlay.style.display = 'none'; });
            checkoutOverlay.addEventListener('click', function(e){ if (e.target === checkoutOverlay) checkoutOverlay.style.display = 'none'; });

            function renderAccountOrders(orders) {
                if (!orders || orders.length === 0) {
                    accountOrders.innerHTML = '<p style="text-align:center; color:#94a3b8; font-size:13px; padding:16px 0;">Nenhum pedido ainda.</p>';
                    return;
                }
                var statusLabels = { pending: 'Pendente', paid: 'Pago', processing: 'Em Preparo', shipped: 'Enviado', delivered: 'Entregue', cancelled: 'Cancelado' };
                accountOrders.innerHTML = orders.map(function(o){
                    return '' +
                        '<div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #f1f5f9; font-size:13px;">' +
                            '<div>' +
                                '<p style="margin:0; font-weight:600; color:#1e293b;">#' + o.id.slice(0, 8) + '</p>' +
                                '<p style="margin:0; color:#94a3b8; font-size:12px;">' + new Date(o.created_at).toLocaleDateString('pt-BR') + '</p>' +
                            '</div>' +
                            '<div style="text-align:right;">' +
                                '<p style="margin:0; font-weight:700; color:#0f172a;">' + formatMoney(o.total) + '</p>' +
                                '<p style="margin:0; color:#64748b; font-size:12px;">' + (statusLabels[o.status] || o.status) + '</p>' +
                            '</div>' +
                        '</div>';
                }).join('');
            }

            async function refreshAccountView() {
                var session = loadCustomerSession();
                if (session && session.token) {
                    try {
                        var resp = await fetch(apiBaseUrl + '/api/store/customer/me', { headers: { 'Authorization': 'Bearer ' + session.token } });
                        if (!resp.ok) throw new Error('invalid session');
                        var data = await resp.json();
                        accountGuest.style.display = 'none';
                        accountLoggedIn.style.display = 'block';
                        accountName.textContent = data.customer.full_name;
                        accountEmail.textContent = data.customer.email;
                        renderAccountOrders(data.orders);
                    } catch (err) {
                        saveCustomerSession(null);
                        accountGuest.style.display = 'block';
                        accountLoggedIn.style.display = 'none';
                    }
                } else {
                    accountGuest.style.display = 'block';
                    accountLoggedIn.style.display = 'none';
                }
            }

            document.addEventListener('click', function(e){
                var accountBtn = e.target.closest('[data-store-account]');
                if (!accountBtn) return;
                loginError.style.display = 'none';
                registerError.style.display = 'none';
                accountOverlay.style.display = 'flex';
                refreshAccountView();
            });
            accountClose.addEventListener('click', function(){ accountOverlay.style.display = 'none'; });
            accountOverlay.addEventListener('click', function(e){ if (e.target === accountOverlay) accountOverlay.style.display = 'none'; });

            // ── Verificar CEP (área de entrega) ──────────────────────────
            document.addEventListener('click', function(e){
                var cepCheckBtn = e.target.closest('[data-store-cep-check]');
                if (!cepCheckBtn) return;
                cepCheckResult.style.display = 'none';
                cepCheckInput.value = '';
                cepCheckOverlay.style.display = 'flex';
            });
            cepCheckClose.addEventListener('click', function(){ cepCheckOverlay.style.display = 'none'; });
            cepCheckOverlay.addEventListener('click', function(e){ if (e.target === cepCheckOverlay) cepCheckOverlay.style.display = 'none'; });

            function showCepCheckResult(message, ok) {
                cepCheckResult.style.display = 'block';
                cepCheckResult.style.background = ok ? '#dcfce7' : '#fee2e2';
                cepCheckResult.style.color = ok ? '#166534' : '#991b1b';
                cepCheckResult.textContent = message;
            }

            cepCheckForm.addEventListener('submit', async function(e){
                e.preventDefault();
                var digits = (cepCheckInput.value || '').replace(/\D/g, '');
                if (digits.length !== 8) {
                    showCepCheckResult('Digite um CEP válido (8 dígitos).', false);
                    return;
                }
                cepCheckSubmit.disabled = true;
                cepCheckSubmit.textContent = 'Verificando...';
                try {
                    var resp = await fetch(apiBaseUrl + '/api/store/check-cep', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ projectId: projectId, cep: digits })
                    });
                    var result = await resp.json();
                    if (!resp.ok) throw new Error(result.error || 'Falha ao verificar CEP.');
                    showCepCheckResult(result.allowed ? 'Boa notícia! Entregamos nessa região.' : 'Infelizmente ainda não entregamos nessa região.', !!result.allowed);
                } catch (err) {
                    showCepCheckResult('Não foi possível verificar agora. Tente novamente.', false);
                } finally {
                    cepCheckSubmit.disabled = false;
                    cepCheckSubmit.textContent = 'Verificar';
                }
            });

            var tabButtons = accountGuest.querySelectorAll('[data-bkx-tab]');
            Array.prototype.forEach.call(tabButtons, function(btn){
                btn.addEventListener('click', function(){
                    var tab = btn.getAttribute('data-bkx-tab');
                    Array.prototype.forEach.call(tabButtons, function(b){
                        b.style.borderBottomColor = b === btn ? '#1e293b' : 'transparent';
                        b.style.color = b === btn ? '#1e293b' : '#94a3b8';
                    });
                    loginForm.style.display = tab === 'login' ? 'flex' : 'none';
                    registerForm.style.display = tab === 'register' ? 'flex' : 'none';
                });
            });

            loginForm.addEventListener('submit', async function(e){
                e.preventDefault();
                loginError.style.display = 'none';
                var fd = new FormData(loginForm);
                try {
                    var resp = await fetch(apiBaseUrl + '/api/store/customer/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ projectId: projectId, email: fd.get('email'), password: fd.get('password') })
                    });
                    var data = await resp.json();
                    if (!resp.ok) throw new Error(data.error || 'Não foi possível entrar.');
                    saveCustomerSession(data);
                    loginForm.reset();
                    refreshAccountView();
                } catch (err) {
                    loginError.textContent = err.message;
                    loginError.style.display = 'block';
                }
            });

            registerForm.addEventListener('submit', async function(e){
                e.preventDefault();
                registerError.style.display = 'none';
                var fd = new FormData(registerForm);
                try {
                    var resp = await fetch(apiBaseUrl + '/api/store/customer/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            projectId: projectId, fullName: fd.get('fullName'), email: fd.get('email'),
                            phone: fd.get('phone'), password: fd.get('password')
                        })
                    });
                    var data = await resp.json();
                    if (!resp.ok) throw new Error(data.error || 'Não foi possível criar a conta.');
                    saveCustomerSession(data);
                    registerForm.reset();
                    refreshAccountView();
                } catch (err) {
                    registerError.textContent = err.message;
                    registerError.style.display = 'block';
                }
            });

            accountLogout.addEventListener('click', function(){
                saveCustomerSession(null);
                accountOverlay.style.display = 'none';
            });

            var cepInput = checkoutForm.querySelector('input[name="cep"]');
            cepInput.addEventListener('blur', function(){
                var cep = cepInput.value.replace(/\\D/g, '');
                if (cep.length !== 8) return;
                cepResult.textContent = 'Buscando...';
                fetch('https://viacep.com.br/ws/' + cep + '/json/')
                    .then(function(r){ return r.json(); })
                    .then(function(d){
                        if (d.erro) { cepResult.textContent = ''; return; }
                        checkoutForm.querySelector('input[name="street"]').value = d.logradouro || '';
                        checkoutForm.querySelector('input[name="district"]').value = d.bairro || '';
                        checkoutForm.querySelector('input[name="city"]').value = d.localidade || '';
                        checkoutForm.querySelector('input[name="state"]').value = d.uf || '';
                        cepResult.textContent = (d.logradouro || '') + (d.bairro ? ', ' + d.bairro : '');
                    })
                    .catch(function(){ cepResult.textContent = ''; });
            });

            async function supaFetch(pathAndQuery, options) {
                options = options || {};
                options.headers = Object.assign({
                    'apikey': supabaseAnonKey,
                    'Authorization': 'Bearer ' + supabaseAnonKey,
                    'Content-Type': 'application/json'
                }, options.headers || {});
                var resp = await fetch(supabaseUrl + '/rest/v1/' + pathAndQuery, options);
                if (!resp.ok) throw new Error('supabase request failed: ' + pathAndQuery);
                var text = await resp.text();
                return text ? JSON.parse(text) : null;
            }

            checkoutForm.addEventListener('submit', async function(e){
                e.preventDefault();
                checkoutError.style.display = 'none';
                var cart = loadCart();
                if (cart.length === 0) return;

                var fd = new FormData(checkoutForm);
                var vals = {};
                fd.forEach(function(v, k){ vals[k] = v; });
                var paymentMethod = vals.paymentMethod || (${JSON.stringify(pixEnabled)} ? 'pix' : 'stripe');

                checkoutSubmit.disabled = true;
                checkoutSubmit.textContent = 'Processando...';

                try {
                    var address = { cep: vals.cep, street: vals.street, number: vals.number, complement: vals.complement, district: vals.district, city: vals.city, state: vals.state, type: 'shipping' };
                    var loggedInSession = loadCustomerSession();
                    var customerId;

                    if (loggedInSession && loggedInSession.customer) {
                        // Logged-in customer: reuse their account id directly, no guest lookup/creation needed.
                        customerId = loggedInSession.customer.id;
                    } else {
                        var existingCustomers = await supaFetch('customers?project_id=eq.' + projectId + '&email=eq.' + encodeURIComponent(vals.email) + '&select=id', { method: 'GET' });
                        if (existingCustomers && existingCustomers.length > 0) {
                            customerId = existingCustomers[0].id;
                        } else {
                            var newCustomers = await supaFetch('customers', {
                                method: 'POST',
                                headers: { 'Prefer': 'return=representation' },
                                body: JSON.stringify({ project_id: projectId, full_name: vals.fullName, email: vals.email, document: vals.document, phone: vals.phone, addresses: [address] })
                            });
                            customerId = newCustomers[0].id;
                        }
                    }

                    var subtotal = cart.reduce(function(sum, i){ return sum + i.price * i.qty; }, 0);
                    var newOrders = await supaFetch('orders', {
                        method: 'POST',
                        headers: { 'Prefer': 'return=representation' },
                        body: JSON.stringify({
                            project_id: projectId, customer_id: customerId, customer_name: vals.fullName, customer_email: vals.email,
                            total: subtotal, subtotal: subtotal, status: 'pending', payment_status: 'unpaid',
                            payment_method: paymentMethod, shipping_address: address
                        })
                    });
                    var order = newOrders[0];

                    await supaFetch('order_items', {
                        method: 'POST',
                        headers: { 'Prefer': 'return=minimal' },
                        body: JSON.stringify(cart.map(function(item){
                            return { order_id: order.id, product_id: item.id, title: item.title, quantity: item.qty, unit_price: item.price, total_price: item.price * item.qty };
                        }))
                    });

                    if (paymentMethod === 'stripe') {
                        var resp = await fetch(apiBaseUrl + '/api/store/create-checkout-session', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ projectId: projectId, orderId: order.id, returnUrl: window.location.href.split('?')[0] })
                        });
                        var sessionData = await resp.json();
                        if (!resp.ok || !sessionData.url) throw new Error(sessionData.error || 'Falha ao iniciar pagamento.');
                        window.location.href = sessionData.url;
                        return;
                    }

                    saveCart([]);
                    renderCart();
                    checkoutForm.style.display = 'none';
                    checkoutSuccessMsg.textContent = pixKey
                        ? 'Pague via Pix para a chave: ' + pixKey + '. Assim que confirmarmos o pagamento, seu pedido será preparado.'
                        : 'Entraremos em contato para combinar o pagamento.';
                    checkoutSuccess.style.display = 'block';
                } catch (err) {
                    console.error('Checkout error:', err);
                    checkoutError.textContent = 'Não foi possível concluir o pedido. Tente novamente.';
                    checkoutError.style.display = 'block';
                } finally {
                    checkoutSubmit.disabled = false;
                    checkoutSubmit.textContent = 'Confirmar Pedido';
                }
            });

            function showBanner(text, ok) {
                banner.textContent = text;
                banner.style.background = ok ? '#dcfce7' : '#fee2e2';
                banner.style.color = ok ? '#166534' : '#991b1b';
                banner.style.display = 'block';
                setTimeout(function(){ banner.style.display = 'none'; }, 8000);
            }

            var params = new URLSearchParams(window.location.search);
            var sessionId = params.get('session_id');
            var orderId = params.get('order_id');
            if (sessionId && orderId && apiBaseUrl) {
                fetch(apiBaseUrl + '/api/store/confirm-order', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ projectId: projectId, orderId: orderId, sessionId: sessionId })
                })
                    .then(function(r){ return r.json(); })
                    .then(function(d){
                        if (d.paid) { saveCart([]); showBanner('Pagamento confirmado! Obrigado pela compra.', true); }
                        else { showBanner('Pagamento não confirmado. Se você concluiu o pagamento, aguarde alguns instantes.', false); }
                    })
                    .catch(function(){ showBanner('Não foi possível confirmar o pagamento.', false); })
                    .finally(function(){
                        params.delete('session_id');
                        params.delete('order_id');
                        var newSearch = params.toString();
                        var newUrl = window.location.pathname + (newSearch ? '?' + newSearch : '') + window.location.hash;
                        window.history.replaceState({}, '', newUrl);
                    });
            }

            // ── Produtos ao vivo ─────────────────────────────────────────────
            // Product grids (store_virtual sections, and search/category results) never
            // have products baked into the published HTML — they're always fetched live
            // from Supabase, so new/edited products show up without republishing the site.
            var isLojaMode = ${isLojaMode};
            var hasProductTemplate = ${hasProductTemplate};

            function renderProductCards(products, opts) {
                opts = opts || {};
                var btnColor = opts.btnColor || '#1e293b';
                var showDiscountBadge = opts.showDiscountBadge !== false;
                var showTag = opts.showTag !== false;
                var showBrand = opts.showBrand === true;
                var showOldPrice = opts.showOldPrice !== false;
                var cs = opts.cardStyle || {};
                if (!products || products.length === 0) {
                    return '<div style="grid-column:1/-1; text-align:center; padding:40px; color:#94a3b8;">Nenhum produto encontrado.</div>';
                }

                var cardWrapperStyle = 'background:#fff; border:' + (cs.borderWidth || '1px') + ' solid ' + (cs.borderColor || '#e2e8f0') + '; border-radius:' + (cs.borderRadius || '12px') + '; box-shadow:' + (cs.shadow || 'none') + '; overflow:hidden; display:flex; flex-direction:column;';
                var contentPadding = [cs.paddingTop || '16px', cs.paddingRight || '16px', cs.paddingBottom || '16px', cs.paddingLeft || '16px'].join(' ');
                var titleStyle = 'font-size:15px; font-family:' + (cs.titleFont || 'inherit') + '; font-weight:' + (cs.titleWeight || '600') + '; color:' + (cs.titleColor || '#1e293b') + '; margin:0 0 8px;';
                var brandStyle = 'font-size:11px; font-family:' + (cs.brandFont || 'inherit') + '; font-weight:' + (cs.brandWeight || '400') + '; color:' + (cs.brandColor || '#94a3b8') + ';';
                var oldPriceStyle = 'font-size:12px; font-family:' + (cs.oldPriceFont || 'inherit') + '; font-weight:' + (cs.oldPriceWeight || '400') + '; color:' + (cs.oldPriceColor || '#94a3b8') + '; text-decoration:line-through;';
                var priceStyle = 'font-size:18px; font-family:' + (cs.priceFont || 'inherit') + '; font-weight:' + (cs.priceWeight || '700') + '; color:' + (cs.priceColor || '#0f172a') + '; margin-bottom:12px;';
                var btnStyle = 'display:flex; align-items:center; justify-content:center; gap:8px; width:100%; cursor:pointer; margin-bottom:8px; font-family:' + (cs.btnFont || 'inherit') + '; font-weight:' + (cs.btnWeight || '700') + '; font-size:' + (cs.btnSize || '13px') + '; border-radius:' + (cs.btnRadius || '8px') + '; border-width:' + (cs.btnBorderWidth || '0px') + '; border-style:solid; border-color:' + (cs.btnBorderColor || 'transparent') + '; color:' + (cs.btnTextColor || '#fff') + '; background:' + (cs.btnBgColor || btnColor) + '; padding:' + [cs.btnPaddingTop || '10px', cs.btnPaddingRight || '10px', cs.btnPaddingBottom || '10px', cs.btnPaddingLeft || '10px'].join(' ') + ';';
                var btnClassAttr = cs.btnClass ? ' class="' + cs.btnClass + '"' : '';

                return products.map(function(p){
                    var hasPromo = p.promotional_price > 0;
                    var price = hasPromo ? p.promotional_price : p.price;
                    var discountPct = (hasPromo && p.price > 0) ? Math.round((1 - (p.promotional_price / p.price)) * 100) : 0;
                    var images = p.images || [];
                    var img = images[0] || '';
                    var imgHtml = img ? '<img src="' + img + '" style="width:100%; height:100%; object-fit:cover;" />' : '';
                    var titleSafe = (p.title || '').replace(/"/g, '&quot;');
                    var productHref = (hasProductTemplate && p.slug) ? (p.slug + '.html') : '';
                    var brandName = (p.brands && p.brands.name) || '';
                    var productTags = (p.product_tags || []).map(function(pt){ return pt.tags; }).filter(Boolean);

                    var links = {};
                    try { links = typeof p.dimensions === 'string' ? JSON.parse(p.dimensions || '{}') : (p.dimensions || {}); } catch (e) { links = {}; }
                    var hasAnyLink = !!(links.mercadolivre || links.shopee || links.aliexpress || links.custom_link);

                    var actionsHtml = '';
                    if (isLojaMode) {
                        // With a product page available, "Comprar" on the listing takes the
                        // shopper there first (same page the image/title already link to) —
                        // adding to the cart happens on that page's own button, not here.
                        if (productHref) {
                            actionsHtml = '<a href="' + productHref + '"' + btnClassAttr + ' style="' + btnStyle + ' text-decoration:none;">Comprar</a>';
                        } else {
                            actionsHtml = '<button type="button"' + btnClassAttr + ' data-store-add data-product-id="' + p.id + '" data-product-title="' + titleSafe + '" data-product-price="' + price + '" data-product-image="' + img + '" style="' + btnStyle + '">Comprar</button>';
                        }
                    } else {
                        if (links.mercadolivre) actionsHtml += '<a href="' + links.mercadolivre + '" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:8px; background:#FFE600; color:#2D3277; padding:8px; border-radius:8px; font-size:12px; font-weight:700; text-decoration:none; margin-bottom:8px;">Mercado Livre</a>';
                        if (links.shopee) actionsHtml += '<a href="' + links.shopee + '" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:8px; background:#EE4D2D; color:#fff; padding:8px; border-radius:8px; font-size:12px; font-weight:700; text-decoration:none; margin-bottom:8px;">Shopee</a>';
                        if (links.aliexpress) actionsHtml += '<a href="' + links.aliexpress + '" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:8px; background:#FF4747; color:#fff; padding:8px; border-radius:8px; font-size:12px; font-weight:700; text-decoration:none; margin-bottom:8px;">AliExpress</a>';
                        if (links.custom_link) actionsHtml += '<a href="' + links.custom_link + '" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:8px; background:#1e293b; color:#fff; padding:8px; border-radius:8px; font-size:12px; font-weight:700; text-decoration:none; margin-bottom:8px;">' + (links.custom_link_text || 'Ver mais') + '</a>';
                        if (!hasAnyLink) actionsHtml = '<div style="text-align:center; font-size:11px; color:#94a3b8; font-style:italic; padding:10px; border:1px dashed #e2e8f0; border-radius:8px;">Produto sob consulta</div>';
                    }

                    var priceHtml = '';
                    if (!p.price_on_request) {
                        priceHtml = (hasPromo && showOldPrice ? '<span style="' + oldPriceStyle + '">' + formatMoney(p.price) + '</span>' : '') +
                            '<span style="' + priceStyle + '">' + formatMoney(price) + '</span>';
                    }

                    var imageBlock = '<div style="aspect-ratio:1/1; background:#f8fafc; position:relative;">' + imgHtml +
                        (hasPromo && showDiscountBadge && discountPct > 0 ? '<span style="position:absolute; top:10px; right:10px; background:#22c55e; color:#fff; font-size:11px; font-weight:800; padding:4px 9px; border-radius:99px;">&#8595; ' + discountPct + '%</span>' : '') +
                        '</div>';
                    var brandHtml = (showBrand && brandName) ? '<span style="' + brandStyle + '">' + brandName.replace(/"/g, '&quot;') + '</span>' : '';
                    var tagHtml = (showTag && productTags.length > 0) ? '<span style="align-self:flex-start; background:' + (productTags[0].color || '#0f172a') + '; color:#fff; font-size:10px; font-weight:800; padding:4px 10px; border-radius:99px;">' + (productTags[0].name || '').replace(/"/g, '&quot;') + '</span>' : '';
                    var titleBlock = '<h3 style="' + titleStyle + '">' + titleSafe + '</h3>';
                    if (productHref) {
                        imageBlock = '<a href="' + productHref + '" style="display:block;">' + imageBlock + '</a>';
                        titleBlock = '<a href="' + productHref + '" style="text-decoration:none;">' + titleBlock + '</a>';
                    }

                    return '' +
                        '<div style="' + cardWrapperStyle + '">' +
                            imageBlock +
                            '<div style="padding:' + contentPadding + '; display:flex; flex-direction:column; gap:6px; flex:1;">' +
                                tagHtml + brandHtml +
                                titleBlock +
                                '<div style="margin-top:auto; display:flex; flex-direction:column; gap:4px;">' + priceHtml + actionsHtml + '</div>' +
                            '</div>' +
                        '</div>';
                }).join('');
            }

            async function loadProductGrid(grid) {
                var filter = grid.getAttribute('data-store-grid-filter') || 'all';
                var count = parseInt(grid.getAttribute('data-store-grid-count'), 10) || 8;
                var btnColor = grid.getAttribute('data-store-grid-btn-color') || '#385090';
                var cardStyleAttr = grid.getAttribute('data-card-style');
                var cardOpts = {
                    btnColor: btnColor,
                    showDiscountBadge: grid.getAttribute('data-store-grid-show-discount') !== 'false',
                    showTag: grid.getAttribute('data-store-grid-show-tag') !== 'false',
                    showBrand: grid.getAttribute('data-store-grid-show-brand') === 'true',
                    showOldPrice: grid.getAttribute('data-store-grid-show-old-price') !== 'false',
                    cardStyle: cardStyleAttr ? (function(){ try { return JSON.parse(cardStyleAttr); } catch (e) { return {}; } })() : {}
                };

                var query = 'products?project_id=eq.' + projectId + '&status=eq.active&limit=' + count + '&order=created_at.desc';
                if (filter && filter !== 'all') query += '&category_id=eq.' + encodeURIComponent(filter);

                try {
                    var products = await supaFetch(query + '&select=*,brands(name),product_tags(tags(name,color))', { method: 'GET' });
                    grid.innerHTML = renderProductCards(products, cardOpts);
                } catch (err) {
                    console.error('Store grid load error:', err);
                    grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:40px; color:#94a3b8;">Não foi possível carregar os produtos.</div>';
                }
            }

            async function runLiveStoreQuery(term, categoryId) {
                var grids = document.querySelectorAll('[data-store-grid]');
                if (grids.length === 0) return;

                var query = 'products?project_id=eq.' + projectId + '&status=eq.active';
                if (term) query += '&title=ilike.*' + encodeURIComponent(term) + '*';
                if (categoryId) query += '&category_id=eq.' + encodeURIComponent(categoryId);

                try {
                    var products = await supaFetch(query + '&select=*,brands(name),product_tags(tags(name,color))', { method: 'GET' });
                    var html = renderProductCards(products, { btnColor: '#1e293b' });
                    Array.prototype.forEach.call(grids, function(grid){ grid.innerHTML = html; grid.style.display = 'grid'; grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(220px, 1fr))'; grid.style.gap = '24px'; });
                } catch (err) {
                    console.error('Store search error:', err);
                }
            }

            // ── Vitrine com filtros laterais (Destaques/Preço/Marca/Categoria) ──
            // The whole active catalog is fetched once and filtered/sorted/counted
            // client-side — fine for small/medium stores and avoids needing count
            // RPCs/views in Postgres just to power the sidebar's facet numbers.
            function initStoreCatalog(container) {
                var showDiscountBadge = container.getAttribute('data-store-catalog-show-discount') !== 'false';
                var showTag = container.getAttribute('data-store-catalog-show-tag') !== 'false';
                var showBrand = container.getAttribute('data-store-catalog-show-brand') === 'true';
                var showOldPrice = container.getAttribute('data-store-catalog-show-old-price') !== 'false';
                var btnColor = container.getAttribute('data-store-catalog-btn-color') || '#385090';
                var cardStyleAttr = container.getAttribute('data-card-style');
                var cardStyle = cardStyleAttr ? (function(){ try { return JSON.parse(cardStyleAttr); } catch (e) { return {}; } })() : {};

                var gridEl = container.querySelector('[data-catalog-grid]');
                var groups = {
                    tags: container.querySelector('[data-catalog-filter-group="tags"]'),
                    price: container.querySelector('[data-catalog-filter-group="price"]'),
                    brand: container.querySelector('[data-catalog-filter-group="brand"]'),
                    category: container.querySelector('[data-catalog-filter-group="category"]')
                };

                var urlParams = new URLSearchParams(window.location.search);
                var state = {
                    tags: urlParams.get('tag') ? urlParams.get('tag').split(',').filter(Boolean) : [],
                    brands: urlParams.get('marca') ? urlParams.get('marca').split(',').filter(Boolean) : [],
                    categories: urlParams.get('categoria') ? [urlParams.get('categoria')] : [],
                    priceMin: urlParams.get('precoMin') || '',
                    priceMax: urlParams.get('precoMax') || '',
                    sort: urlParams.get('ordenar') || 'relevancia',
                    search: (urlParams.get('busca') || '').toLowerCase()
                };

                var allProducts = [];

                function priceOf(p) { return (p.promotional_price > 0) ? p.promotional_price : p.price; }

                // Turns raw digits (as typed, cents-based) into a "125,00" display —
                // same mask approach as the currency inputs in the product editor.
                function formatCentsDigits(digits) {
                    if (!digits) return '';
                    return (parseFloat(digits) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                }

                function maskPriceInput(input) {
                    if (!input) return;
                    input.addEventListener('input', function(){
                        var digits = input.value.replace(/\D/g, '');
                        input.setAttribute('data-digits', digits);
                        input.value = formatCentsDigits(digits);
                    });
                }

                function matches(p, exclude) {
                    if (exclude !== 'tags' && state.tags.length > 0) {
                        var tagIds = (p.product_tags || []).map(function(pt){ return pt.tags && String(pt.tags.id); });
                        if (!state.tags.some(function(id){ return tagIds.indexOf(id) !== -1; })) return false;
                    }
                    if (exclude !== 'brand' && state.brands.length > 0 && state.brands.indexOf(String(p.brand_id)) === -1) return false;
                    if (exclude !== 'category' && state.categories.length > 0 && state.categories.indexOf(String(p.category_id)) === -1) return false;
                    if (exclude !== 'price') {
                        var price = priceOf(p);
                        if (state.priceMin !== '' && price < parseFloat(state.priceMin)) return false;
                        if (state.priceMax !== '' && price > parseFloat(state.priceMax)) return false;
                    }
                    if (state.search && (p.title || '').toLowerCase().indexOf(state.search) === -1) return false;
                    return true;
                }

                function buildFacets(exclude, entriesFn) {
                    var base = allProducts.filter(function(p){ return matches(p, exclude); });
                    var map = {};
                    base.forEach(function(p){
                        entriesFn(p).forEach(function(entry){
                            if (!entry) return;
                            if (!map[entry.id]) map[entry.id] = { id: entry.id, name: entry.name, count: 0 };
                            map[entry.id].count++;
                        });
                    });
                    return Object.keys(map).map(function(k){ return map[k]; }).sort(function(a, b){ return a.name.localeCompare(b.name, 'pt-BR'); });
                }

                function tagEntries(p) { return (p.product_tags || []).map(function(pt){ return pt.tags ? { id: String(pt.tags.id), name: pt.tags.name } : null; }); }
                function brandEntries(p) { return (p.brand_id && p.brands && p.brands.name) ? [{ id: String(p.brand_id), name: p.brands.name }] : []; }
                function categoryEntries(p) { return (p.category_id && p.categories && p.categories.name) ? [{ id: String(p.category_id), name: p.categories.name }] : []; }

                function renderOptions(groupEl, facets, selected, onToggle) {
                    var optionsEl = groupEl.querySelector('[data-catalog-options]');
                    if (!optionsEl) return;
                    if (facets.length === 0) {
                        optionsEl.innerHTML = '<p style="font-size:12px; color:#94a3b8; margin:0;">Nenhuma opção disponível.</p>';
                        return;
                    }
                    optionsEl.innerHTML = facets.map(function(f){
                        var checked = selected.indexOf(f.id) !== -1 ? 'checked' : '';
                        var nameSafe = (f.name || '').replace(/"/g, '&quot;');
                        return '<label style="display:flex; align-items:center; gap:8px; padding:4px 0; font-size:13px; color:#334155; cursor:pointer;">' +
                            '<input type="checkbox" data-catalog-option-value="' + f.id.replace(/"/g, '&quot;') + '" ' + checked + ' style="width:14px; height:14px; flex-shrink:0;" />' +
                            '<span style="flex:1;">' + nameSafe + '</span>' +
                            '<span style="color:#94a3b8; font-size:12px;">(' + f.count + ')</span>' +
                        '</label>';
                    }).join('');
                    Array.prototype.forEach.call(optionsEl.querySelectorAll('input[type=checkbox]'), function(input){
                        input.addEventListener('change', function(){ onToggle(input.getAttribute('data-catalog-option-value'), input.checked); });
                    });
                }

                function updateUrl() {
                    var p = new URLSearchParams(window.location.search);
                    if (state.tags.length) p.set('tag', state.tags.join(',')); else p.delete('tag');
                    if (state.brands.length) p.set('marca', state.brands.join(',')); else p.delete('marca');
                    if (state.categories.length) p.set('categoria', state.categories[0]); else p.delete('categoria');
                    if (state.priceMin) p.set('precoMin', state.priceMin); else p.delete('precoMin');
                    if (state.priceMax) p.set('precoMax', state.priceMax); else p.delete('precoMax');
                    if (state.sort && state.sort !== 'relevancia') p.set('ordenar', state.sort); else p.delete('ordenar');
                    var qs = p.toString();
                    var newUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
                    window.history.replaceState({}, '', newUrl);
                }

                function render() {
                    if (groups.tags) {
                        renderOptions(groups.tags, buildFacets('tags', tagEntries), state.tags, function(id, checked){
                            state.tags = checked ? state.tags.concat([id]) : state.tags.filter(function(v){ return v !== id; });
                            render();
                        });
                    }
                    if (groups.brand) {
                        renderOptions(groups.brand, buildFacets('brand', brandEntries), state.brands, function(id, checked){
                            state.brands = checked ? state.brands.concat([id]) : state.brands.filter(function(v){ return v !== id; });
                            render();
                        });
                    }
                    if (groups.category) {
                        renderOptions(groups.category, buildFacets('category', categoryEntries), state.categories, function(id, checked){
                            state.categories = checked ? state.categories.concat([id]) : state.categories.filter(function(v){ return v !== id; });
                            render();
                        });
                    }

                    if (groups.price) {
                        var minInput = groups.price.querySelector('[data-catalog-price-min]');
                        var maxInput = groups.price.querySelector('[data-catalog-price-max]');
                        if (minInput && document.activeElement !== minInput) {
                            var minDigits = state.priceMin ? String(Math.round(parseFloat(state.priceMin) * 100)) : '';
                            minInput.setAttribute('data-digits', minDigits);
                            minInput.value = formatCentsDigits(minDigits);
                        }
                        if (maxInput && document.activeElement !== maxInput) {
                            var maxDigits = state.priceMax ? String(Math.round(parseFloat(state.priceMax) * 100)) : '';
                            maxInput.setAttribute('data-digits', maxDigits);
                            maxInput.value = formatCentsDigits(maxDigits);
                        }
                    }

                    var sortLabels = { relevancia: 'Relevância', menor_preco: 'Menor preço', maior_preco: 'Maior preço' };
                    var sortLabelEl = container.querySelector('[data-catalog-sort-label]');
                    if (sortLabelEl) sortLabelEl.textContent = sortLabels[state.sort] || 'Relevância';
                    Array.prototype.forEach.call(container.querySelectorAll('[data-catalog-sort-option]'), function(btn){
                        btn.style.background = btn.getAttribute('data-catalog-sort-option') === state.sort ? '#f1f5f9' : '#fff';
                    });

                    var filtered = allProducts.filter(function(p){ return matches(p, null); });
                    if (state.sort === 'menor_preco') filtered.sort(function(a, b){ return priceOf(a) - priceOf(b); });
                    else if (state.sort === 'maior_preco') filtered.sort(function(a, b){ return priceOf(b) - priceOf(a); });
                    gridEl.innerHTML = renderProductCards(filtered, { btnColor: btnColor, showDiscountBadge: showDiscountBadge, showTag: showTag, showBrand: showBrand, showOldPrice: showOldPrice, cardStyle: cardStyle });

                    updateUrl();
                }

                Array.prototype.forEach.call(container.querySelectorAll('[data-catalog-toggle]'), function(btn){
                    btn.addEventListener('click', function(){
                        var body = btn.parentElement.querySelector('[data-catalog-body]');
                        var chevron = btn.querySelector('[data-catalog-chevron]');
                        if (!body) return;
                        var isOpen = body.style.display !== 'none';
                        body.style.display = isOpen ? 'none' : 'block';
                        if (chevron) chevron.style.transform = isOpen ? 'rotate(180deg)' : 'none';
                    });
                });

                if (groups.price) {
                    maskPriceInput(groups.price.querySelector('[data-catalog-price-min]'));
                    maskPriceInput(groups.price.querySelector('[data-catalog-price-max]'));
                }

                var applyPriceBtn = container.querySelector('[data-catalog-apply-price]');
                if (applyPriceBtn && groups.price) {
                    applyPriceBtn.addEventListener('click', function(){
                        var minInput = groups.price.querySelector('[data-catalog-price-min]');
                        var maxInput = groups.price.querySelector('[data-catalog-price-max]');
                        var minDigits = minInput ? minInput.getAttribute('data-digits') : '';
                        var maxDigits = maxInput ? maxInput.getAttribute('data-digits') : '';
                        state.priceMin = minDigits ? String(parseFloat(minDigits) / 100) : '';
                        state.priceMax = maxDigits ? String(parseFloat(maxDigits) / 100) : '';
                        render();
                    });
                }

                var sortToggle = container.querySelector('[data-catalog-sort-toggle]');
                var sortMenu = container.querySelector('[data-catalog-sort-menu]');
                if (sortToggle && sortMenu) {
                    sortToggle.addEventListener('click', function(e){
                        e.stopPropagation();
                        sortMenu.style.display = sortMenu.style.display === 'block' ? 'none' : 'block';
                    });
                    document.addEventListener('click', function(){ sortMenu.style.display = 'none'; });
                    Array.prototype.forEach.call(sortMenu.querySelectorAll('[data-catalog-sort-option]'), function(btn){
                        btn.addEventListener('click', function(e){
                            e.stopPropagation();
                            state.sort = btn.getAttribute('data-catalog-sort-option');
                            sortMenu.style.display = 'none';
                            render();
                        });
                    });
                }

                supaFetch('products?project_id=eq.' + projectId + '&status=eq.active&limit=500&order=created_at.desc&select=*,brands(name),categories(name),product_tags(tags(id,name,color))', { method: 'GET' })
                    .then(function(products){
                        allProducts = products || [];
                        render();
                    })
                    .catch(function(err){
                        console.error('Store catalog load error:', err);
                        gridEl.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:40px; color:#94a3b8;">Não foi possível carregar os produtos.</div>';
                    });
            }

            Array.prototype.forEach.call(document.querySelectorAll('[data-store-catalog]'), function(el){ initStoreCatalog(el); });

            var storeParams = new URLSearchParams(window.location.search);
            var searchTerm = storeParams.get('busca');
            var categoryFilter = storeParams.get('categoria');
            if (searchTerm || categoryFilter) {
                runLiveStoreQuery(searchTerm, categoryFilter);
            } else {
                Array.prototype.forEach.call(document.querySelectorAll('[data-store-grid-dynamic]'), function(grid){ loadProductGrid(grid); });
            }

            renderCart();
        })();
        </script>
    `;
};

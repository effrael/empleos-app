

function gt_calendario_viaje_shortcode($atts) {
    $atts = shortcode_atts(array(
        'dias_bloqueo' => 45,
        'titulo'       => 'Fecha de Viaje',
    ), $atts);

    $calendar_id = 'gt-calendar-' . uniqid();

    ob_start();
    ?>
    <div class="gt-calendar-wrapper">


        <div class="gt-calendar" id="<?php echo esc_attr($calendar_id); ?>" data-bloqueo="<?php echo esc_attr($atts['dias_bloqueo']); ?>">
		        <h3 class="gt-calendar-title">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            <?php echo esc_html($atts['titulo']); ?>
            <span class="gt-required">*</span>
        </h3>
            <div class="gt-calendar-header">
                <button type="button" class="gt-nav-btn gt-prev" aria-label="Mes anterior">
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path fill="#fff" fill-rule="evenodd" d="m5.293 8l3.854 3.854l.707-.707L6.707 8l3.147-3.146l-.707-.708z" clip-rule="evenodd"/></svg>
		
                </button>
                <div class="gt-month-year"></div>
                <button type="button" class="gt-nav-btn gt-next" aria-label="Mes siguiente">
                   <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="m10.207 8l-3.854 3.854l-.707-.707L8.793 8L5.646 4.854l.707-.708z" clip-rule="evenodd"/></svg>
                </button>
            </div>

            <div class="gt-weekdays">
                <div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div><div>Dom</div>
            </div>

            <div class="gt-days"></div>

            <div class="gt-selected-info">
                <span class="gt-selected-label">Fecha seleccionada:</span>
                <span class="gt-selected-date">Ninguna</span>
            </div>

            <p class="gt-calendar-note">
                ⓘ Reservas disponibles a partir de <?php echo esc_html($atts['dias_bloqueo']); ?> días desde hoy.
            </p>

            <div class="gt-alert" style="display:none;">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                <span>Por favor, selecciona una fecha de viaje antes de continuar.</span>
            </div>

            <input type="hidden" name="fecha_viaje_seleccionada" class="gt-fecha-input" value="">
        </div>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode('calendario_viaje', 'gt_calendario_viaje_shortcode');


// 2. Cargar estilos y scripts
function gt_calendario_assets() {
    ?>
    <style id="gt-calendar-styles">
        :root {
            --gt-primary: #0a1e52;
            --gt-primary-light: #1a3575;
            --gt-accent: #f5a623;
            --gt-accent-light: #ffc766;
            --gt-bg: #ffffff;
            --gt-bg-soft: #f8f9fc;
            --gt-border: #e4e8f0;
            --gt-text: #1a2238;
            --gt-text-muted: #8892a6;
            --gt-blocked: #f5f5f5;
            --gt-blocked-text: #c4c9d4;
            --gt-success: #10b981;
            --gt-danger: #ef4444;
        }

        .gt-calendar-wrapper {
            margin: 25px 0;
            font-family: inherit;
        }

        .gt-calendar-title {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 20px;
            font-weight: 700;
            color: var(--gt-primary);
            margin: 0 0 15px 0;
            padding-bottom:4px;
            border-bottom: 2px solid var(--gt-border);
        }

        .gt-calendar-title svg { color: var(--gt-accent); }

        .gt-required {
            color: var(--gt-danger);
            font-size: 22px;
            line-height: 1;
        }

        .gt-calendar {
            background: var(--gt-bg);
            border: 1px solid var(--gt-border);
            border-radius: 14px;
            padding: 20px;
            box-shadow: 0 4px 20px rgba(10, 30, 82, 0.08);
            max-width: 100%;
        }

        .gt-calendar-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 18px;
            padding: 10px 5px;
        }

        .gt-nav-btn {
            background: var(--gt-primary);
            color: #fff;
            border: none;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            transition: all 0.25s ease;
            box-shadow: 0 2px 8px rgba(10, 30, 82, 0.25);
        }

        .gt-nav-btn:hover:not(:disabled) {
            background: var(--gt-accent);
            transform: scale(1.08);
        }
/* FIX: Forzar renderizado de SVGs */
.gt-calendar-wrapper svg,
.gt-calendar svg {
    display: inline-block !important;
    vertical-align: middle !important;
    fill: none !important;
    overflow: visible !important;
    flex-shrink: 0 !important;
}

.gt-calendar-title svg {
    stroke: #f5a623 !important;
    width: 22px !important;
    height: 22px !important;
}

.gt-nav-btn svg {
    stroke: #ffffff !important;
    width: 18px !important;
    height: 18px !important;
}

.gt-nav-btn:hover:not(:disabled) svg {
    stroke: #ffffff !important;
}

.gt-alert svg {
    stroke: #ef4444 !important;
    width: 18px !important;
    height: 18px !important;
    flex-shrink: 0 !important;
}
        .gt-nav-btn:disabled {
            background: var(--gt-border);
            cursor: not-allowed;
            transform: none;
            box-shadow: none;
        }

        .gt-month-year {
            font-size: 18px;
            font-weight: 700;
            color: var(--gt-primary);
            text-transform: capitalize;
            letter-spacing: 0.3px;
        }

        .gt-weekdays {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            gap: 4px;
            margin-bottom: 8px;
        }

        .gt-weekdays div {
            text-align: center;
            font-size: 12px;
            font-weight: 700;
            color: var(--gt-text-muted);
            padding: 8px 0;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .gt-days {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            gap: 4px;
        }

        .gt-day {
            aspect-ratio: 1 / 1;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            font-weight: 600;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.2s ease;
            color: var(--gt-text);
            background: var(--gt-bg-soft);
            border: 1.5px solid transparent;
            user-select: none;
            position: relative;
        }

        .gt-day.gt-empty {
            background: transparent;
            cursor: default;
        }

        /* Días disponibles con mini indicador */
        .gt-day.gt-available {
            background: #eaf3ff;
            color: var(--gt-primary);
            border-color: #c9dcf5;
            font-weight: 700;
        }

        .gt-day.gt-available::after {
            content: '';
            position: absolute;
            bottom: 4px;
            left: 50%;
            transform: translateX(-50%);
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: var(--gt-success);
        }

        .gt-day.gt-available:hover {
            background: var(--gt-accent-light);
            color: var(--gt-primary);
            border-color: var(--gt-accent);
            transform: translateY(-2px);
            box-shadow: 0 4px 10px rgba(245, 166, 35, 0.3);
        }

        .gt-day.gt-blocked {
            background: var(--gt-blocked);
            color: var(--gt-blocked-text);
            cursor: not-allowed;
            text-decoration: line-through;
        }

        .gt-day.gt-today {
            border-color: var(--gt-primary);
            font-weight: 800;
        }

        .gt-day.gt-selected {
            background: var(--gt-primary) !important;
            color: #fff !important;
            border-color: var(--gt-accent) !important;
            box-shadow: 0 4px 15px rgba(10, 30, 82, 0.4);
            transform: translateY(-1px);
        }

        .gt-day.gt-selected::after {
            background: var(--gt-accent) !important;
        }

        .gt-selected-info {
            margin-top: 20px;
            padding: 14px 18px;
            background: linear-gradient(135deg, var(--gt-primary) 0%, var(--gt-primary-light) 100%);
            border-radius: 10px;
            color: #fff;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 8px;
            transition: all 0.3s ease;
        }

        .gt-selected-info.gt-has-date {
            box-shadow: 0 6px 20px rgba(10, 30, 82, 0.3);
        }

        .gt-selected-label {
            font-size: 13px;
            opacity: 0.85;
            font-weight: 500;
        }

        .gt-selected-date {
            font-size: 15px;
            font-weight: 700;
            color: var(--gt-accent-light);
        }

        .gt-legend {
            display: flex;
            justify-content: center;
            gap: 18px;
            margin-top: 15px;
            flex-wrap: wrap;
            padding-top: 15px;
            border-top: 1px dashed var(--gt-border);
        }

        .gt-legend-item {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 12px;
            color: var(--gt-text-muted);
            font-weight: 500;
        }

        .gt-dot {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            display: inline-block;
        }

        .gt-dot-available { background: #eaf3ff; border: 1.5px solid #c9dcf5; }
        .gt-dot-selected { background: var(--gt-primary); border: 1.5px solid var(--gt-accent); }
        .gt-dot-blocked { background: var(--gt-blocked); border: 1.5px solid var(--gt-blocked-text); }

        .gt-calendar-note {
            margin: 12px 0 0 0;
            font-size: 12px;
            color: var(--gt-text-muted);
            text-align: center;
            font-style: italic;
        }

        /* Alerta visual */
        .gt-alert {
            margin-top: 15px;
            padding: 12px 16px;
            background: #fef2f2;
            border: 1.5px solid var(--gt-danger);
            border-radius: 10px;
            color: var(--gt-danger);
            font-size: 13px;
            font-weight: 600;
            display: flex !important;
            align-items: center;
            gap: 10px;
            animation: gt-shake 0.5s ease;
        }

        .gt-alert[style*="none"] {
            display: none !important;
        }

        @keyframes gt-shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-8px); }
            75% { transform: translateX(8px); }
        }

        /* Botones bloqueados */
        .gt-btn-disabled {
            opacity: 0.5 !important;
            pointer-events: none !important;
            cursor: not-allowed !important;
            filter: grayscale(40%);
        }

        /* Tooltip sobre botones bloqueados */
        .gt-btn-wrapper {
            position: relative;
        }

        .gt-btn-wrapper::before {
            content: '👆 Selecciona una fecha primero';
            position: absolute;
            top: -35px;
            left: 50%;
            transform: translateX(-50%);
            background: var(--gt-primary);
            color: #fff;
            padding: 6px 12px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            white-space: nowrap;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.3s;
            z-index: 100;
        }

        .gt-btn-wrapper:hover::before {
            opacity: 1;
        }

        /* Responsive */
        @media (max-width: 480px) {
            .gt-calendar { padding: 15px; }
            .gt-calendar-title { font-size: 18px; }
            .gt-month-year { font-size: 16px; }
            .gt-day { font-size: 13px; }
            .gt-legend { gap: 10px; }
            .gt-legend-item { font-size: 11px; }
        }
    </style>

    <script id="gt-calendar-script">
    document.addEventListener('DOMContentLoaded', function() {
        const calendars = document.querySelectorAll('.gt-calendar');
        if (calendars.length === 0) return;

        // Selectores de los botones de WooCommerce/WoodMart
        const botonesCompra = document.querySelectorAll(
            '.single_add_to_cart_button, ' +
            'button[name="add-to-cart"], ' +
            '.wd-buy-now-btn, ' +
            '.buy-now-button, ' +
            'a.buy_now_button, ' +
            '.wd-add-to-cart-form button[type="submit"]'
        );

        let fechaGlobalSeleccionada = false;

        // Función para bloquear/desbloquear botones
        function toggleBotonesCompra(bloquear) {
            botonesCompra.forEach(function(btn) {
                if (bloquear) {
                    btn.classList.add('gt-btn-disabled');
                    btn.setAttribute('data-gt-bloqueado', 'true');
                } else {
                    btn.classList.remove('gt-btn-disabled');
                    btn.removeAttribute('data-gt-bloqueado');
                }
            });
        }

        // Bloquear botones al inicio
        toggleBotonesCompra(true);

        // Interceptar clicks en botones cuando están bloqueados
        botonesCompra.forEach(function(btn) {
            btn.addEventListener('click', function(e) {
                if (btn.getAttribute('data-gt-bloqueado') === 'true' || !fechaGlobalSeleccionada) {
                    e.preventDefault();
                    e.stopPropagation();

                    // Mostrar alerta en el primer calendario
                    const alert = document.querySelector('.gt-alert');
                    if (alert) {
                        alert.style.display = 'flex';
                        alert.style.animation = 'none';
                        setTimeout(() => { alert.style.animation = 'gt-shake 0.5s ease'; }, 10);

                        // Scroll al calendario
                        document.querySelector('.gt-calendar-wrapper').scrollIntoView({
                            behavior: 'smooth',
                            block: 'center'
                        });
                    }
                    return false;
                }
            }, true);
        });

        calendars.forEach(function(calendar) {
            const diasBloqueo = parseInt(calendar.dataset.bloqueo) || 45;
            const monthYearEl = calendar.querySelector('.gt-month-year');
            const daysEl = calendar.querySelector('.gt-days');
            const prevBtn = calendar.querySelector('.gt-prev');
            const nextBtn = calendar.querySelector('.gt-next');
            const selectedDateEl = calendar.querySelector('.gt-selected-date');
            const selectedInfo = calendar.querySelector('.gt-selected-info');
            const hiddenInput = calendar.querySelector('.gt-fecha-input');
            const alertEl = calendar.querySelector('.gt-alert');

            const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

            const hoy = new Date();
            hoy.setHours(0, 0, 0, 0);

            const fechaMinima = new Date(hoy);
            fechaMinima.setDate(fechaMinima.getDate() + diasBloqueo);

            // 🎯 CAMBIO CLAVE: Iniciar en el mes de la fecha mínima (donde ya hay fechas disponibles)
            let mesActual = fechaMinima.getMonth();
            let anioActual = fechaMinima.getFullYear();
            let fechaSeleccionada = null;

            function renderCalendario() {
                daysEl.innerHTML = '';
                monthYearEl.textContent = meses[mesActual] + ' ' + anioActual;

                let primerDia = new Date(anioActual, mesActual, 1).getDay();
                primerDia = primerDia === 0 ? 6 : primerDia - 1;

                const diasEnMes = new Date(anioActual, mesActual + 1, 0).getDate();

                for (let i = 0; i < primerDia; i++) {
                    const emptyDay = document.createElement('div');
                    emptyDay.className = 'gt-day gt-empty';
                    daysEl.appendChild(emptyDay);
                }

                for (let d = 1; d <= diasEnMes; d++) {
                    const dayEl = document.createElement('div');
                    dayEl.className = 'gt-day';
                    dayEl.textContent = d;

                    const fechaDia = new Date(anioActual, mesActual, d);
                    fechaDia.setHours(0, 0, 0, 0);

                    if (fechaDia.getTime() === hoy.getTime()) {
                        dayEl.classList.add('gt-today');
                    }

                    if (fechaDia < fechaMinima) {
                        dayEl.classList.add('gt-blocked');
                    } else {
                        dayEl.classList.add('gt-available');

                        if (fechaSeleccionada && fechaDia.getTime() === fechaSeleccionada.getTime()) {
                            dayEl.classList.add('gt-selected');
                        }

                        dayEl.addEventListener('click', function() {
                            fechaSeleccionada = new Date(fechaDia);
                            const diaSemana = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][fechaSeleccionada.getDay()];
                            selectedDateEl.textContent = diaSemana + ', ' + d + ' de ' + meses[mesActual] + ' ' + anioActual;

                            const mm = String(mesActual + 1).padStart(2, '0');
                            const dd = String(d).padStart(2, '0');
                            const fechaFormateada = anioActual + '-' + mm + '-' + dd;
                            hiddenInput.value = fechaFormateada;

                            // Marcar como seleccionada globalmente
                            fechaGlobalSeleccionada = true;
                            selectedInfo.classList.add('gt-has-date');

                            // Ocultar alerta
                            if (alertEl) alertEl.style.display = 'none';

                            // Desbloquear botones de compra
                            toggleBotonesCompra(false);

                            // Guardar en un input que WooCommerce pueda leer
                            let wooInput = document.querySelector('input[name="gt_fecha_viaje"]');
if (!wooInput) {
    wooInput = document.createElement('input');
    wooInput.type = 'hidden';
    wooInput.name = 'gt_fecha_viaje';
    const form = document.querySelector('form.cart') || document.querySelector('.wd-add-to-cart-form');
    if (form) form.appendChild(wooInput);
}
wooInput.value = fechaFormateada;
// 🆕 Actualizar el botón de WhatsApp con la fecha seleccionada
const whatsappBtns = document.querySelectorAll('.gt-whatsapp-btn');
whatsappBtns.forEach(function(btn) {
    const telefono = btn.getAttribute('data-telefono');
    const tituloTour = btn.getAttribute('data-titulo-tour');
    const urlTour = window.location.href.split('?')[0]; // URL limpia sin parámetros
    const fechaTexto = diaSemana + ', ' + d + ' de ' + meses[mesActual] + ' ' + anioActual;

    const mensajeConFecha = '*Hola*, estoy interesado en este tour: ' + tituloTour +
                            '\n\n' +
                            '📅 *Fecha de viaje deseada:* ' + fechaTexto +
                            '\n' +
                            '🔗 *Ver tour:* ' + urlTour +
                            '\n\n' +
                            'Quisiera más información, por favor.';

    const mensajeCodificado = encodeURIComponent(mensajeConFecha);
    btn.setAttribute('href', 'https://wa.me/' + telefono + '?text=' + mensajeCodificado);
});
renderCalendario();
                        });
                    }

                    daysEl.appendChild(dayEl);
                }

                // Deshabilitar "anterior" si no hay fechas disponibles en meses previos
                const fechaInicioMes = new Date(anioActual, mesActual, 1);
                const fechaMinimaMes = new Date(fechaMinima.getFullYear(), fechaMinima.getMonth(), 1);
                prevBtn.disabled = fechaInicioMes <= fechaMinimaMes;
            }

            prevBtn.addEventListener('click', function() {
                if (prevBtn.disabled) return;
                mesActual--;
                if (mesActual < 0) {
                    mesActual = 11;
                    anioActual--;
                }
                renderCalendario();
            });

            nextBtn.addEventListener('click', function() {
                mesActual++;
                if (mesActual > 11) {
                    mesActual = 0;
                    anioActual++;
                }
                renderCalendario();
            });

            renderCalendario();
        });
    });
    </script>
    <?php
}
add_action('wp_footer', 'gt_calendario_assets');


/**
 * ============================================
 * INTEGRACIÓN CON WOOCOMMERCE
 * Guarda la fecha en el carrito y en el pedido
 * ============================================
 */

// 3. Validar que se haya seleccionado una fecha antes de añadir al carrito
add_filter('woocommerce_add_to_cart_validation', 'gt_validar_fecha_viaje', 10, 3);
function gt_validar_fecha_viaje($passed, $product_id, $quantity) {
    if (empty($_POST['gt_fecha_viaje'])) {
        wc_add_notice(__('Por favor, selecciona una fecha de viaje antes de añadir al carrito.', 'gt'), 'error');
        return false;
    }
    return $passed;
}

// 4. Guardar la fecha en los datos del carrito
add_filter('woocommerce_add_cart_item_data', 'gt_agregar_fecha_al_carrito', 10, 3);
function gt_agregar_fecha_al_carrito($cart_item_data, $product_id, $variation_id) {
    if (!empty($_POST['gt_fecha_viaje'])) {
        $cart_item_data['gt_fecha_viaje'] = sanitize_text_field($_POST['gt_fecha_viaje']);
        $cart_item_data['unique_key'] = md5(microtime() . rand());
    }
    return $cart_item_data;
}

// 5. Mostrar la fecha en el carrito y checkout
add_filter('woocommerce_get_item_data', 'gt_mostrar_fecha_en_carrito', 10, 2);
function gt_mostrar_fecha_en_carrito($item_data, $cart_item) {
    if (!empty($cart_item['gt_fecha_viaje'])) {
        $fecha = date_i18n('l, d \d\e F \d\e Y', strtotime($cart_item['gt_fecha_viaje']));
        $item_data[] = array(
            'key'     => __('Fecha de Viaje', 'gt'),
            'value'   => ucfirst($fecha),
            'display' => '',
        );
    }
    return $item_data;
}

// 6. Guardar la fecha en el pedido final
add_action('woocommerce_checkout_create_order_line_item', 'gt_guardar_fecha_en_pedido', 10, 4);
function gt_guardar_fecha_en_pedido($item, $cart_item_key, $values, $order) {
    if (!empty($values['gt_fecha_viaje'])) {
        $fecha = date_i18n('l, d \d\e F \d\e Y', strtotime($values['gt_fecha_viaje']));
        $item->add_meta_data(__('Fecha de Viaje', 'gt'), ucfirst($fecha));
    }
}
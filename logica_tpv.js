// logica_tpv.js
let carrito = [];
let modoVentaActual = 'unidad'; 

// --- Funciones Globales para el TPV ---

window.reiniciarVenta = function() {
    const resetear = confirm("¿Desea iniciar una nueva venta? Esto vaciará el carrito y reseteará el descuento.");
    if (resetear) {
        carrito = [];
        const inputDescuento = document.getElementById('descuento-personal');
        if (inputDescuento) inputDescuento.value = 0;
        renderizarCarrito();
        alert("¡Nueva venta iniciada! Carrito reseteado.");
    }
};

window.inicializarTPV = function(modo) {
    modoVentaActual = modo;

    const productoTarjetas = document.querySelectorAll('.tarjeta-producto');
    const btnCheckout = document.querySelector('.btn-checkout');
    const btnPagar = document.getElementById('btnPagarModal');
    
    // Inicializar listeners
    btnCheckout.addEventListener('click', abrirModalPago);
    btnPagar.addEventListener('click', procesarPago);
    
    // Evento de click para cada tarjeta de producto
    productoTarjetas.forEach(tarjeta => {
        tarjeta.addEventListener('click', () => {
            const nombre = tarjeta.getAttribute('data-nombre');
            const formato = tarjeta.getAttribute('data-formato');
            
            let precioBase;
            let unidadMedida; 
            
            if (modoVentaActual === 'unidad') {
                precioBase = parseFloat(tarjeta.getAttribute('data-precio-unidad'));
                unidadMedida = 'unidad';
            } else if (modoVentaActual === 'mayor' || modoVentaActual === 'personalizada') {
                precioBase = parseFloat(tarjeta.getAttribute('data-precio-caja'));
                unidadMedida = 'caja';
            }
            agregarProductoACarrito(nombre, formato, precioBase, unidadMedida);
        });
    });

    renderizarCarrito(); 
};

function agregarProductoACarrito(nombre, formato, precioBase, unidadMedida) {
    const itemKey = `${nombre}-${formato}-${unidadMedida}`; 
    const itemEncontrado = carrito.find(item => item.key === itemKey);

    if (itemEncontrado) {
        itemEncontrado.cantidad += 1;
    } else {
        carrito.push({
            key: itemKey,
            nombre: nombre,
            formato: formato,
            precioUnitario: precioBase,
            cantidad: 1,
            medida: unidadMedida
        });
    }
    renderizarCarrito();
}

window.renderizarCarrito = function() {
    const carritoItemsContainer = document.getElementById('carrito-items');
    const totalDisplay = document.getElementById('total-a-pagar'); 
    const inputDescuento = document.getElementById('descuento-personal');
    const totalContainer = document.querySelector('.total-container');

    carritoItemsContainer.innerHTML = '';
    let subtotalVenta = 0;
    let descuentoTotal = 0;
    
    carrito.forEach(item => {
        const subtotalItem = item.precioUnitario * item.cantidad;
        subtotalVenta += subtotalItem;
        
        const itemDiv = document.createElement('div');
        itemDiv.className = 'carrito-item';
        itemDiv.innerHTML = `
            <span>${item.cantidad} x ${item.nombre} (${item.medida})</span>
            <span>S/ ${subtotalItem.toFixed(2)}</span>
        `;
        carritoItemsContainer.appendChild(itemDiv);
    });
    
    // Remover filas antiguas de descuento
    totalContainer.querySelectorAll('.descuento-row').forEach(row => row.remove());

    if (modoVentaActual === 'personalizada' && inputDescuento) {
        const porcentajeDesc = parseFloat(inputDescuento.value) || 0;
        if (porcentajeDesc > 0) {
            descuentoTotal = subtotalVenta * (porcentajeDesc / 100);
            
            const descuentoRow = document.createElement('div');
            descuentoRow.className = 'carrito-item descuento-row';
            descuentoRow.style.color = '#28a745'; 
            descuentoRow.innerHTML = `
                <strong>Descuento (${porcentajeDesc.toFixed(0)}%):</strong>
                <strong>-S/ ${descuentoTotal.toFixed(2)}</strong>
            `;
            totalContainer.insertBefore(descuentoRow, totalDisplay.parentElement); 
        }
    }
    
    const totalFinal = subtotalVenta - descuentoTotal;
    totalDisplay.textContent = `S/ ${totalFinal.toFixed(2)}`;
    return totalFinal; 
};


// --- LÓGICA DEL FORMULARIO DE PAGO MODAL (Checkout) ---

function abrirModalPago() {
    if (carrito.length === 0) {
        alert("El carrito está vacío. Agregue productos para completar la venta.");
        return;
    }
    
    const totalAPagar = renderizarCarrito();
    const modalPago = document.getElementById('pagoModal');
    const totalInput = document.getElementById('montoTotalPago');
    const montoEfectivo = document.getElementById('montoEfectivo');
    const metodoPago = document.getElementById('metodoPago');
    const vueltoDisplay = document.getElementById('vueltoDisplay');

    // Resetear valores y establecer el total
    totalInput.value = totalAPagar.toFixed(2);
    montoEfectivo.value = totalAPagar.toFixed(2);
    metodoPago.value = 'efectivo'; // Default
    vueltoDisplay.textContent = 'S/ 0.00';
    
    // Mostrar/Ocultar campo de efectivo basado en el método
    metodoPago.addEventListener('change', actualizarCamposPago);
    montoEfectivo.addEventListener('input', calcularVuelto);
    montoEfectivo.focus(); // Enfocar el campo para facilitar el ingreso

    // Mostrar el modal
    modalPago.style.display = 'block';
    calcularVuelto(); // Calcular vuelto inicial
}

window.cerrarModalPago = function() {
    document.getElementById('pagoModal').style.display = 'none';
};

function actualizarCamposPago() {
    const metodo = document.getElementById('metodoPago').value;
    const efectivoGroup = document.getElementById('efectivoGroup');
    const totalAPagar = parseFloat(document.getElementById('montoTotalPago').value);
    const montoEfectivo = document.getElementById('montoEfectivo');

    if (metodo === 'efectivo') {
        efectivoGroup.style.display = 'block';
        montoEfectivo.value = ''; // Limpiar para que el cajero ingrese el monto
        montoEfectivo.focus();
    } else {
        efectivoGroup.style.display = 'none';
        montoEfectivo.value = totalAPagar.toFixed(2); // Auto-igualar el monto para transferencia
    }
    calcularVuelto();
}

function calcularVuelto() {
    const totalAPagar = parseFloat(document.getElementById('montoTotalPago').value);
    const montoEfectivo = parseFloat(document.getElementById('montoEfectivo').value) || 0;
    const metodo = document.getElementById('metodoPago').value;
    const vueltoDisplay = document.getElementById('vueltoDisplay');
    
    let vuelto = 0;

    if (metodo === 'efectivo') {
        vuelto = montoEfectivo - totalAPagar;
    } 
    // Para transferencia, el vuelto siempre es 0 (se asume monto exacto)

    vueltoDisplay.textContent = `S/ ${vuelto.toFixed(2)}`;
    vueltoDisplay.style.color = vuelto < 0 ? '#d9534f' : '#28a745';
}


function procesarPago() {
    const totalAPagar = parseFloat(document.getElementById('montoTotalPago').value);
    const metodoPago = document.getElementById('metodoPago').value;
    let montoPagado;
    let vuelto;

    if (metodoPago === 'efectivo') {
        montoPagado = parseFloat(document.getElementById('montoEfectivo').value);
        vuelto = montoPagado - totalAPagar;
        if (vuelto < 0) {
            alert("Monto insuficiente. Por favor, ingrese la cantidad correcta.");
            return;
        }
    } else { // Transferencia
        montoPagado = totalAPagar;
        vuelto = 0;
    }
    
    // Si llegamos aquí, el pago es exitoso
    cerrarModalPago();
    
    // --- Preparación del Recibo ---
    const metodoDisplay = metodoPago.toUpperCase();
    const fecha = new Date().toLocaleString();
    const idVenta = Math.floor(Math.random() * 100000) + 10000;
    
    const itemsHTML = carrito.map(item => `
        <div class="voucher-item">
            <span>${item.cantidad} x ${item.nombre} (${item.medida})</span>
            <span>S/ ${(item.precioUnitario * item.cantidad).toFixed(2)}</span>
        </div>
    `).join('');

    // Mostrar Recibo
    mostrarRecibo({
        items: itemsHTML,
        total: totalAPagar.toFixed(2),
        pago: montoPagado.toFixed(2),
        vuelto: vuelto.toFixed(2),
        metodo: metodoDisplay,
        fecha: fecha,
        idVenta: idVenta,
        modoVenta: modoVentaActual.toUpperCase()
    });
    
    // Reiniciar el carrito para la siguiente venta
    carrito = [];
    const inputDescuento = document.getElementById('descuento-personal');
    if (inputDescuento) inputDescuento.value = 0;
    renderizarCarrito();
}

// --- LÓGICA DEL RECIBO MODAL ---

function mostrarRecibo(data) {
    const modal = document.getElementById('reciboModal');
    const contenido = document.getElementById('reciboContenido');
    
    // ... (El contenido de la función es igual al anterior) ...
    contenido.innerHTML = `
        <div id="voucher-printable">
            <h3 style="text-align: center; margin-bottom: 5px; color: #1f3a93;">CERVECERÍA PERUANA TPV</h3>
            <p style="text-align: center; border-bottom: 1px dashed #333; padding-bottom: 10px; margin-bottom: 10px;">
                RUC: 2050XXXXXX1 | VENTA: #${data.idVenta}
            </p>
            <p><strong>Fecha/Hora:</strong> ${data.fecha}</p>
            <p><strong>Modo Venta:</strong> ${data.modoVenta}</p>
            <hr style="border-top: 1px dashed #333; margin: 10px 0;">
            
            <h4 style="margin: 5px 0;">Productos:</h4>
            ${data.items}

            <hr style="border-top: 1px dashed #333; margin: 10px 0;">

            <div class="voucher-total-line">
                <strong>TOTAL VENTA:</strong>
                <strong>S/ ${data.total}</strong>
            </div>

            <h4 style="margin: 10px 0 5px;">Detalle de Pago:</h4>
            <div class="voucher-total-line">
                <span>Método:</span>
                <span style="font-weight: bold; color: ${data.metodo === 'EFECTIVO' ? '#28a745' : '#007bff'};">${data.metodo}</span>
            </div>
            <div class="voucher-total-line">
                <span>Monto Pagado:</span>
                <span>S/ ${data.pago}</span>
            </div>
            <div class="voucher-total-line" style="font-size: 1.1em; color: #d9534f;">
                <strong>VUELTO:</strong>
                <strong>S/ ${data.vuelto}</strong>
            </div>
            
            <p style="text-align: center; margin-top: 20px;">
                ¡GRACIAS POR SU COMPRA!
            </p>
        </div>
    `;

    modal.style.display = 'block';
}

window.imprimirRecibo = function() {
    const contenido = document.getElementById('voucher-printable').innerHTML;
    const ventanaImpresion = window.open('', '', 'height=600,width=400');
    
    ventanaImpresion.document.write('<html><head><title>Recibo de Venta</title>');
    // Estilos de impresión para formato de recibo pequeño
    ventanaImpresion.document.write('<style>');
    ventanaImpresion.document.write('body { font-family: monospace; font-size: 10pt; width: 80mm; margin: 0; padding: 10mm; }');
    ventanaImpresion.document.write('.voucher-item { display: flex; justify-content: space-between; margin-bottom: 5px; }');
    ventanaImpresion.document.write('.voucher-total-line { display: flex; justify-content: space-between; margin-top: 5px; }');
    ventanaImpresion.document.write('hr { border-top: 1px dashed #000; margin: 10px 0; }');
    ventanaImpresion.document.write('</style>');
    ventanaImpresion.document.write('</head><body>');
    ventanaImpresion.document.write(contenido);
    ventanaImpresion.document.write('</body></html>');
    ventanaImpresion.document.close();
    
    ventanaImpresion.print();
}

window.cerrarRecibo = function() {
    document.getElementById('reciboModal').style.display = 'none';
}
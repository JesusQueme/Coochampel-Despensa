import { useState, useEffect } from 'react'
import { supabase } from '../../supabase/supabase'
import Layout from '../componentes/Layout'

export default function Ganancias() {
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])
  const [detalles, setDetalles] = useState([])
  const [totalGanancia, setTotalGanancia] = useState(0)
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    cargarDatos()
  }, [fecha])

  const cargarDatos = async () => {
    setCargando(true)
    setDetalles([])
    setTotalGanancia(0)

    console.log('📅 Fecha seleccionada:', fecha)

    // ✅ PASO 1: Traer TODAS las ventas
    const { data: todasVentas, error: errorVentas } = await supabase
      .from('ventas')
      .select('id, fecha, total')
      .order('fecha', { ascending: false })

    if (errorVentas) {
      console.error('❌ Error:', errorVentas)
      setCargando(false)
      return
    }

    console.log('📋 Todas las ventas:', todasVentas)

    // ✅ PASO 2: Filtrar por fecha en hora Guatemala
    const ventasDelDia = todasVentas.filter(v => {
      const fechaGT = new Date(new Date(v.fecha).getTime() - 6 * 60 * 60 * 1000)
      const fechaStr = fechaGT.toISOString().split('T')[0]
      return fechaStr === fecha
    })

    console.log(`✅ Ventas del día ${fecha}:`, ventasDelDia)

    if (ventasDelDia.length === 0) {
      setCargando(false)
      return
    }

    // ✅ PASO 3: Traer los detalles — ¡usando el nombre correcto de la columna!
    const idsVentas = ventasDelDia.map(v => v.id)
    console.log('🔍 Buscando detalles donde id_venta IN:', idsVentas)

    const { data: detallesVenta, error: errorDetalles } = await supabase
      .from('detalle_venta')
      .select('*')
      .in('id_venta', idsVentas)  // ✅ ¡Este era el nombre correcto!

    if (errorDetalles) {
      console.error('❌ Error detalles:', errorDetalles)
      setCargando(false)
      return
    }

    console.log('📦 Detalles encontrados:', detallesVenta)

    if (!detallesVenta || detallesVenta.length === 0) {
      setCargando(false)
      return
    }

    // ✅ PASO 4: Traer los nombres y precios de los productos
    const idsProductos = [...new Set(detallesVenta.map(d => d.id_producto))]
    const { data: productos } = await supabase
      .from('productos')
      .select('id, nombre, precio_compra')
      .in('id', idsProductos)

    console.log('🛒 Productos:', productos)

    // ✅ Calcular ganancias
    const datosConGanancia = detallesVenta.map(d => {
      const producto = productos?.find(p => p.id === d.id_producto)
      const compra = Number(producto?.precio_compra || 0)
      const venta = Number(d.precio_unitario || 0)
      const cant = Number(d.cantidad || 0)
      return {
        nombreProducto: producto?.nombre || 'Producto desconocido',
        cantidad: cant,
        precioCompra: compra,
        precio_unitario: venta,
        gananciaUnit: venta - compra,
        gananciaTotal: (venta - compra) * cant
      }
    })

    setDetalles(datosConGanancia)
    setTotalGanancia(datosConGanancia.reduce((s, d) => s + d.gananciaTotal, 0))
    setCargando(false)
  }

  return (
    <Layout>
      <h1>Ganancias por Producto</h1>

      <div style={{ background: 'white', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
        <label style={{ fontWeight: 'bold' }}>
          Seleccionar fecha:
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            style={{ marginLeft: '0.5rem', padding: '0.3rem' }}
          />
        </label>
      </div>

      {cargando && <p style={{ textAlign: 'center', padding: '1rem' }}>🔄 Cargando...</p>}

      {/* ✅ Sin ventas */}
      {!cargando && detalles.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#6c757d', background: 'white', borderRadius: '8px', fontSize: '1.2rem' }}>
          📭 No hay ventas registradas en esta fecha.
        </div>
      )}

      {/* ✅ Con ventas */}
      {!cargando && detalles.length > 0 && (
        <>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ flex: 1, background: 'white', padding: '1.5rem', borderRadius: '8px', textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#666' }}>Ganancia Total del Día</h3>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#198754' }}>Q{totalGanancia.toFixed(2)}</div>
            </div>
            <div style={{ flex: 1, background: 'white', padding: '1.5rem', borderRadius: '8px', textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#666' }}>Productos Vendidos</h3>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#0d6efd' }}>{detalles.length}</div>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white', borderRadius: '8px', overflow: 'hidden' }}>
            <thead>
              <tr style={{ background: '#f1f3f5' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Producto</th>
                <th style={{ padding: '0.75rem', textAlign: 'center' }}>Cantidad</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Precio Compra</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Precio Venta</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Ganancia Unitaria</th>
                <th style={{ padding: '0.75rem', textAlign: 'right' }}>Ganancia Total</th>
              </tr>
            </thead>
            <tbody>
              {detalles.map((d, i) => (
                <tr key={i}>
                  <td style={{ padding: '0.75rem' }}>{d.nombreProducto}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'center' }}>{d.cantidad}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>Q{d.precioCompra.toFixed(2)}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>Q{Number(d.precio_unitario).toFixed(2)}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right', color: 'green' }}>Q{d.gananciaUnit.toFixed(2)}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: 'bold', color: 'green' }}>Q{d.gananciaTotal.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Layout>
  )
}

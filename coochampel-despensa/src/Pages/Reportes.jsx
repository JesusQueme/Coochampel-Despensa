import { useState } from 'react'
import { supabase } from '../../supabase/supabase'
import Layout from '../componentes/Layout'

export default function Reportes() {
  const [tipo, setTipo] = useState('semana')
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [datos, setDatos] = useState([])
  const [totalGeneral, setTotalGeneral] = useState(0)
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  // ✅ Función corregida para convertir UTC a hora de Guatemala
  const formatearFecha = (fechaISO) => {
    const fecha = new Date(fechaISO)
    // Agregamos 6 horas porque Guatemala está en UTC-6 y la BD guarda en UTC
    const guatemala = new Date(fecha.getTime() - 6 * 60 * 60 * 1000)
    return guatemala.toLocaleString('es-GT', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const generar = async () => {
    setMensaje('')
    setDatos([])
    setTotalGeneral(0)

    let inicio, fin
    const hoy = new Date()

    if (tipo === 'semana') {
      inicio = new Date(hoy); inicio.setDate(hoy.getDate() - hoy.getDay())
      fin = new Date(inicio); fin.setDate(fin.getDate() + 6)
    } else if (tipo === 'mes') {
      inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
      fin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)
    } else if (tipo === 'anio') {
      inicio = new Date(hoy.getFullYear(), 0, 1)
      fin = new Date(hoy.getFullYear(), 11, 31)
    } else if (tipo === 'personalizado' && fechaInicio && fechaFin) {
      inicio = new Date(fechaInicio)
      fin = new Date(fechaFin)
    } else {
      setMensaje(' Seleccione el período completo')
      return
    }

    setCargando(true)
    try {
      // ✅ Consulta corregida: trae el nombre del perfil correctamente
      const { data, error } = await supabase
        .from('ventas')
        .select(`
          id, fecha, total, id_usuario,
          perfiles:id_usuario (nombre)
        `)
        .gte('fecha', inicio.toISOString())
        .lte('fecha', new Date(fin.setHours(23,59,59)).toISOString())
        .order('fecha', { ascending: false })

      if (error) throw error

      if (!data || data.length === 0) {
        setMensaje(' No hay ventas registradas en este período.')
      } else {
        setDatos(data)
        setTotalGeneral(data?.reduce((s, v) => s + Number(v.total), 0) || 0)
        setMensaje(` Reporte generado — ${data.length} venta(s) encontradas`)
      }
    } catch (error) {
      console.error(error)
      setMensaje(' Error: ' + error.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <Layout>
      <h1>Reportes de Ventas</h1>

      <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
        <h3>Filtrar por Período</h3>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <label>
            Tipo:
            <select value={tipo} onChange={(e) => setTipo(e.target.value)} style={{ marginLeft: '0.5rem' }}>
              <option value="semana">Semana Actual</option>
              <option value="mes">Mes Actual</option>
              <option value="anio">Año Actual</option>
              <option value="personalizado">Personalizado</option>
            </select>
          </label>
          {tipo === 'personalizado' && (
            <>
              <label>Del: <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} /></label>
              <label>Al: <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} /></label>
            </>
          )}
          <button className="verde" onClick={generar} disabled={cargando}>
            {cargando ? '🔄 Cargando...' : 'Generar Reporte'}
          </button>
        </div>

        {mensaje && (
          <p style={{
            marginTop: '1rem',
            padding: '0.75rem',
            borderRadius: '4px',
            background: mensaje.includes('') ? '#d1e7dd' : mensaje.includes('') ? '#f8d7da' : '#fff3cd',
            color: mensaje.includes('') ? '#0f5132' : mensaje.includes('') ? '#dc3545' : '#664d03'
          }}>{mensaje}</p>
        )}
      </div>

      {datos.length > 0 && (
        <>
          <div className="tarjetas" style={{ marginBottom: '1rem', display: 'flex', gap: '1rem' }}>
            <div className="tarjeta" style={{ flex: 1, minWidth: '180px', background: 'white', padding: '1.25rem', borderRadius: '8px', textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#666' }}>Total Ventas</h3>
              <div className="numero" style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#198754' }}>Q{totalGeneral.toFixed(2)}</div>
            </div>
            <div className="tarjeta" style={{ flex: 1, minWidth: '180px', background: 'white', padding: '1.25rem', borderRadius: '8px', textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#666' }}>Transacciones</h3>
              <div className="numero" style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#0d6efd' }}>{datos.length}</div>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white', borderRadius: '8px', overflow: 'hidden' }}>
            <thead>
              <tr style={{ background: '#f1f3f5' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Fecha</th>
                <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Vendedor</th>
                <th style={{ padding: '0.75rem', textAlign: 'right', borderBottom: '2px solid #dee2e6' }}>Total Venta</th>
              </tr>
            </thead>
            <tbody>
              {datos.map(v => (
                <tr key={v.id}>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid #dee2e6' }}>
                    {formatearFecha(v.fecha)}
                  </td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid #dee2e6' }}>
                    {v.perfiles?.nombre || 'Cajera'}
                  </td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid #dee2e6', fontWeight: 'bold', textAlign: 'right' }}>
                    Q{Number(v.total).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Layout>
  )
}

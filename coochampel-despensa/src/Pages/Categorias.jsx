import { useEffect, useState } from 'react'
import { supabase } from '../../supabase/supabase'
import { useAuth } from '../../Atentication/AuthContext'
import Layout from '../componentes/Layout'

export default function Categorias() {
  const { perfil } = useAuth()
  const esAdmin = perfil?.rol === 'administrador'
  
  const [categorias, setCategorias] = useState([])
  const [nombre, setNombre] = useState('')
  const [editando, setEditando] = useState(null)
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    cargarCategorias()
  }, [])

  const cargarCategorias = async () => {
    const { data } = await supabase
      .from('categorias')
      .select('*')
      .order('nombre')
    if (data) setCategorias(data)
  }

  const guardar = async (e) => {
    e.preventDefault()
    if (!esAdmin) return
    
    if (!nombre.trim()) {
      setMensaje(' Escribe un nombre para la categoría')
      return
    }

    try {
      if (editando) {
        // ✅ Editar
        const { error } = await supabase
          .from('categorias')
          .update({ nombre: nombre.trim() })
          .eq('id', editando.id)
        
        if (error) throw error
        setMensaje(' Categoría actualizada')
      } else {
        // ✅ Crear nueva
        const { error } = await supabase
          .from('categorias')
          .insert([{ nombre: nombre.trim() }])
        
        if (error) throw error
        setMensaje(' Categoría agregada')
      }

      setNombre('')
      setEditando(null)
      cargarCategorias()
      setTimeout(() => setMensaje(''), 3000)
    } catch (error) {
      setMensaje(' Error: ' + error.message)
    }
  }

  const editar = (cat) => {
    setEditando(cat)
    setNombre(cat.nombre)
    setMensaje('')
  }

  const cancelar = () => {
    setEditando(null)
    setNombre('')
    setMensaje('')
  }

  const eliminar = async (id, nombreCat) => {
    if (!esAdmin) return
    if (!confirm(`¿Eliminar la categoría "${nombreCat}"?\n Esto puede afectar productos que usan esta categoría.`)) return
    
    const { error } = await supabase
      .from('categorias')
      .delete()
      .eq('id', id)
    
    if (error) {
      alert(' No se puede eliminar: hay productos usando esta categoría')
    } else {
      cargarCategorias()
      setMensaje(' Categoría eliminada')
      setTimeout(() => setMensaje(''), 3000)
    }
  }

  return (
    <Layout>
      <h1>Categorías</h1>

      {/* ✅ Formulario — igual que el estilo de Inventario */}
      <div style={{
        background: 'white',
        padding: '1.5rem',
        borderRadius: '8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        marginBottom: '2rem',
        maxWidth: '600px'
      }}>
        <h3>{editando ? ' Editar Categoría' : ' Nueva Categoría'}</h3>
        
        {mensaje && (
          <p style={{ 
            color: mensaje.includes('✅') ? '#0f5132' : '#dc3545',
            background: mensaje.includes('✅') ? '#d1e7dd' : '#f8d7da',
            padding: '0.75rem',
            borderRadius: '4px',
            margin: '1rem 0'
          }}>{mensaje}</p>
        )}
        
        <form onSubmit={guardar} style={{ marginTop: '1rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>
              Nombre de la Categoría
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Bebidas, Snacks, Lácteos..."
              required
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #ced4da',
                borderRadius: '4px',
                fontSize: '1rem'
              }}
            />
          </div>
          
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              type="submit"
              className="verde"
              style={{
                padding: '0.75rem 1.5rem',
                background: '#198754',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '1rem',
                cursor: 'pointer'
              }}
            >
               {editando ? 'Guardar Cambios' : 'Guardar'}
            </button>
            
            {editando && (
              <button
                type="button"
                onClick={cancelar}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  fontSize: '1rem',
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ✅ Tabla de lista — igual que en Inventario */}
      <div style={{
        background: 'white',
        padding: '1.5rem',
        borderRadius: '8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
      }}>
        <h3>Lista de Categorías</h3>
        
        {categorias.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#6c757d', padding: '2rem' }}>
            No hay categorías registradas aún.
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
            <thead>
              <tr style={{ background: '#f8f9fa' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #dee2e6' }}>Nombre</th>
                {esAdmin && <th style={{ padding: '0.75rem', textAlign: 'center', borderBottom: '2px solid #dee2e6' }}>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {categorias.map(cat => (
                <tr key={cat.id}>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid #dee2e6' }}>
                    {cat.nombre}
                  </td>
                  {esAdmin && (
                    <td style={{ padding: '0.75rem', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>
                      <button
                        onClick={() => editar(cat)}
                        style={{
                          padding: '0.4rem 0.8rem',
                          background: '#ffc107',
                          color: '#000',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          marginRight: '0.5rem'
                        }}
                      >
                         Editar
                      </button>
                      <button
                        onClick={() => eliminar(cat.id, cat.nombre)}
                        style={{
                          padding: '0.4rem 0.8rem',
                          background: '#dc3545',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer'
                        }}
                      >
                         Eliminar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  )
}

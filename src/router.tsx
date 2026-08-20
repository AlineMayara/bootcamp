import { PiggyBank } from 'lucide-react'
import {Button} from './components/shared/Button'
import { createBrowserRouter } from 'react-router-dom'


export const router = createBrowserRouter([
  {
   
    children: [
      {
        path: '/',
        element: (
          <>
          <h1>Formulário de Simulação</h1>
          <Button variant="primary" icon={PiggyBank}>clique aqui</Button>
          </>
        ),
      },
      {
          
        
        path: '/resultado/:id',
        element: <h1>Resultados de Simulação</h1> ,
      },
      {
        path: '/historico',
        element: <h1>Histórico de Simulações</h1>,
      },
    ],
  },
])
import React from 'react'
import MicroservicesDemo from './MicroservicesDemo'
import './styles/index.css'
import './styles/App.css'
function App() { return <MicroservicesDemo onBack={() => window.history.back()} /> }
export default App

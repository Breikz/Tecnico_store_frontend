import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App.jsx'
import { FeedbackProvider } from './components/common/FeedbackPopup.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode><FeedbackProvider><App /></FeedbackProvider></React.StrictMode>,
)

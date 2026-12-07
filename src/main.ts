import { createApp } from 'vue'
import App from './App.vue'
import UnfoldDemo from './demo/UnfoldDemo.vue'
import './style.css'
import { startAnalytics } from './analytics'

// ?unfold: a test page for the cube opening up into the board, kept out of analytics
const unfold = new URLSearchParams(location.search).has('unfold')
if (!unfold) startAnalytics()
createApp(unfold ? UnfoldDemo : App).mount('#app')

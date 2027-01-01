import { createApp } from 'vue'
import Review from './Review.vue'
import './review.css'

const data = document.getElementById('catalogue')
const catalogue = JSON.parse(data.textContent)
data.remove()
createApp(Review, catalogue).mount('#app')

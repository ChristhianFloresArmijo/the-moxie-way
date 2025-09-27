import { createApp } from 'vue'
import App from './App.vue'
import { Quasar, Dialog, Notify } from 'quasar'
import quasarLang from 'quasar/lang/es' // idioma español (opcional)
import 'quasar/dist/quasar.css'

const app = createApp(App)

app.use(Quasar, {
  plugins: { Dialog, Notify },
  lang: quasarLang,
})

app.mount('#app')

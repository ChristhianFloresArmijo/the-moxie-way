<script setup>
import { calculateNEWS2 } from './utils/news2Score.js'

const news2Result = ref(null)

const hypercapnic = ref(false)

const oxigenoTipoOptionsNormal = [
  { label: 'On O2', value: 'on O2' },
  { label: 'Room air', value: 'room air' },
]
const oxigenoTipoOptionsHypercapnic = [
  { label: 'On O2', value: 'on O2' },
  { label: 'Room air', value: 'room air' },
]
const oxigenoTipo = ref('on O2')

const spo2OptionsNormal = [
  { label: '≤91%', value: '91' },
  { label: '92-93%', value: '92' },
  { label: '94-95%', value: '94' },
  { label: '≥96%', value: '96' },
]
const spo2OptionsHypercapnic = [
  { label: '≤83%', value: '83' },
  { label: '84-85%', value: '84' },
  { label: '86-87%', value: '86' },
  { label: '88-92%', value: '88' },
  { label: '≥93% (room air)', value: '93ra' },
  { label: '93-94% (O₂)', value: '93o2' },
  { label: '95-96% (O₂)', value: '95o2' },
  { label: '≥97% (O₂)', value: '97o2' },
]

function calcularNEWS2Form() {
  let sistolica = form.presion
  if (typeof sistolica === 'string' && sistolica.includes('/')) {
    sistolica = sistolica.split('/')[0]
  }
  let oxigeno = form.oxigeno
  if (hypercapnic.value) {
    if (oxigeno === '93ra')
      oxigeno = 93 // ≥93% room air
    else if (oxigeno === '93o2')
      oxigeno = 93 // 93-94% O2
    else if (oxigeno === '95o2')
      oxigeno = 95 // 95-96% O2
    else if (oxigeno === '97o2')
      oxigeno = 97 // ≥97% O2
    else oxigeno = Number(oxigeno)
  } else {
    oxigeno = Number(oxigeno)
  }
  // Usar temperatura en Fahrenheit directamente para NEWS2
  news2Result.value = calculateNEWS2({
    respiratoryRate: form.respiracion,
    spo2: oxigeno,
    systolicBP: sistolica,
    pulse: form.pulso,
    temperature: form.temperatura,
    consciousness: form.conciencia || 'a',
    onOxygen: oxigenoTipo.value === 'on O2',
    hypercapnic: hypercapnic.value,
  })
}
import { ref, reactive, computed, onMounted } from 'vue'
import { Notify } from 'quasar'
// Estado y lógica para el modal de registro de atención post-aguda
const showAtencionDialog = ref(false)
const pacienteAtencion = ref(null)

function calcularEdad(fechaNacimiento) {
  if (!fechaNacimiento) return ''
  const hoy = new Date()
  const nacimiento = new Date(fechaNacimiento)
  let edad = hoy.getFullYear() - nacimiento.getFullYear()
  const m = hoy.getMonth() - nacimiento.getMonth()
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
    edad--
  }
  return edad
}

function abrirAtencionPaciente(paciente) {
  pacienteAtencion.value = paciente
  // Prellenar el form con datos del paciente seleccionado
  form.asilo = paciente.FacilityID
  form.paciente = paciente.PatientID
  form.cuarto = paciente.Room
  form.edad = calcularEdad(paciente.DateOfBirth)
  form.presion = ''
  form.respiracion = ''
  form.temperatura = ''
  form.pulso = ''
  form.oxigeno = ''
  form.conciencia = ''
  news2Result.value = null
  showAtencionDialog.value = true
}
// Estado y lógica para eliminar asilos
const showDeleteFacilityDialog = ref(false)
const facilityToDelete = ref(null)

function confirmDeleteFacility(facility) {
  facilityToDelete.value = facility
  showDeleteFacilityDialog.value = true
}

async function deleteFacility() {
  if (!facilityToDelete.value) return
  try {
    const res = await fetch(`${apiUrl}/facility/${facilityToDelete.value.FacilityID}`, {
      method: 'DELETE',
    })
    const data = await res.json()
    if (data.success) {
      // Eliminar del frontend
      asilos.value = asilos.value.filter((a) => a.FacilityID !== facilityToDelete.value.FacilityID)
      delete pacientesPorAsilo[facilityToDelete.value.FacilityID]
      showDeleteFacilityDialog.value = false
      facilityToDelete.value = null
    } else {
      alert('Error al eliminar asilo: ' + data.error)
    }
  } catch (err) {
    alert('Error de conexión con el servidor.')
  }
}
import { QTabPanels, QTabPanel, QTabs, QTab } from 'quasar'
const tab = ref('pacientes')

// Delete dialog state and logic for patients
const showDeleteDialog = ref(false)
const patientToDelete = ref(null)

function confirmDeletePatient(patient) {
  patientToDelete.value = patient
  showDeleteDialog.value = true
}

async function deletePatient() {
  if (!patientToDelete.value) return
  try {
    const res = await fetch(`${apiUrl}/patient/${patientToDelete.value.PatientID}`, {
      method: 'DELETE',
    })
    const data = await res.json()
    if (data.success) {
      // Remove from frontend
      const facId = patientToDelete.value.FacilityID
      pacientesPorAsilo[facId] = pacientesPorAsilo[facId].filter(
        (p) => p.PatientID !== patientToDelete.value.PatientID,
      )
      showDeleteDialog.value = false
      patientToDelete.value = null
    } else {
      alert('Error deleting patient: ' + data.error)
    }
  } catch (err) {
    alert('Error connecting to server.')
  }
}

// Tabla dinámica de pacientes y asilos
const pacientesTabla = computed(() => {
  let lista = []
  for (const asiloKey in pacientesPorAsilo) {
    pacientesPorAsilo[asiloKey].forEach((p) => {
      const facilityObj = asilos.value.find((a) => a.value === asiloKey || a.FacilityID == asiloKey)
      lista.push({
        ...p,
        Facility: facilityObj ? facilityObj.Name : asiloKey,
      })
    })
  }
  return lista
})
onMounted(async () => {
  try {
    // Cargar asilos
    const resFacilities = await fetch(`${apiUrl}/facilities`)
    const dataFacilities = await resFacilities.json()
    if (dataFacilities.success) {
      asilos.value = dataFacilities.facilities.map((fac) => ({
        ...fac,
        label: fac.Name,
        value: fac.FacilityID,
      }))
    }
    // Cargar pacientes
    const resPatients = await fetch(`${apiUrl}/patients`)
    const dataPatients = await resPatients.json()
    if (dataPatients.success) {
      // Agrupar pacientes por FacilityID
      dataPatients.patients.forEach((p) => {
        if (!pacientesPorAsilo[p.FacilityID]) pacientesPorAsilo[p.FacilityID] = []
        pacientesPorAsilo[p.FacilityID].push(p)
      })
    }
  } catch (err) {
    // Opcional: mostrar error de carga
  }
})
import '@quasar/extras/material-icons/material-icons.css'

// data prueba
const asilos = ref([])
const pacientesPorAsilo = reactive({})

const showAsiloDialog = ref(false)
const showPacienteDialog = ref(false)
const nuevoAsilo = reactive({
  Name: '',
  Address: '',
  PhoneNumber: '',
  Email: '',
  FacilityType: null,
})
const nuevoPaciente = reactive({
  FirstName: '',
  LastName: '',
  MRN: '',
  DateOfBirth: '',
  CodeStatus: null,
  FacilityID: null,
  Room: '',
  AdmissionDate: '',
  PatientStatus: '',
})

function agregarAsilo() {
  nuevoAsilo.Name = ''
  nuevoAsilo.Address = ''
  nuevoAsilo.PhoneNumber = ''
  nuevoAsilo.Email = ''
  nuevoAsilo.Capacity = null
  nuevoAsilo.OpeningDate = ''
  nuevoAsilo.FacilityType = null
  showAsiloDialog.value = true
}
function agregarPaciente() {
  nuevoPaciente.FirstName = ''
  nuevoPaciente.LastName = ''
  nuevoPaciente.MRN = ''
  nuevoPaciente.DateOfBirth = ''
  nuevoPaciente.CodeStatus = null
  nuevoPaciente.FacilityID = null
  nuevoPaciente.Room = ''
  nuevoPaciente.AdmissionDate = ''
  nuevoPaciente.PatientStatus = ''
  showPacienteDialog.value = true
}

async function guardarAsilo() {
  if (!nuevoAsilo.Name) return
  try {
    const res = await fetch(`${apiUrl}/facility`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuevoAsilo),
    })
    const data = await res.json()
    if (data.success) {
      asilos.value.push({ ...nuevoAsilo, value: data.FacilityID })
      pacientesPorAsilo[data.FacilityID] = []
      showAsiloDialog.value = false
    } else {
      alert('Error al guardar asilo: ' + data.error)
    }
  } catch (err) {
    alert('Error de conexión con el servidor.')
  }
}
async function guardarPaciente() {
  if (!nuevoPaciente.FirstName || !nuevoPaciente.MRN || !nuevoPaciente.FacilityID) return
  try {
    const res = await fetch(`${apiUrl}/patient`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuevoPaciente),
    })
    const data = await res.json()
    if (data.success) {
      if (!pacientesPorAsilo[nuevoPaciente.FacilityID])
        pacientesPorAsilo[nuevoPaciente.FacilityID] = []
      pacientesPorAsilo[nuevoPaciente.FacilityID].push({ ...nuevoPaciente, value: data.PatientID })
      showPacienteDialog.value = false
    } else {
      alert('Error al guardar paciente: ' + data.error)
    }
  } catch (err) {
    alert('Error de conexión con el servidor.')
  }
}

const form = reactive({
  asilo: null,
  paciente: null,
  cuarto: '',
  edad: '',
  presion: '',
  respiracion: '',
  temperatura: '',
  pulso: '',
  oxigeno: '',
  razonLlamada: '', // Reason of the call
})

const pacientes = computed(() => {
  return form.asilo ? pacientesPorAsilo[form.asilo] : []
})

const apiUrl = import.meta.env.VITE_API_URL
const numeroEnfermera = import.meta.env.VITE_WHATSAPP_TO

if (import.meta.env.DEV) {
  console.log('Dev mode')
}

console.log('to:', numeroEnfermera)

async function enviarFormulario() {
  // Validación de campos obligatorios
  if (
    !form.asilo ||
    !form.paciente ||
    !form.cuarto ||
    !form.edad ||
    !form.presion ||
    !form.respiracion ||
    !form.temperatura ||
    !form.pulso ||
    !form.oxigeno ||
    !form.conciencia
  ) {
    alert('Please fill in all required fields before submitting the form.')
    return
  }
  // Buscar nombre del asilo
  const asiloObj = asilos.value.find((a) => a.FacilityID == form.asilo || a.value == form.asilo)
  const facilityName = asiloObj ? asiloObj.Name : form.asilo
  // Buscar paciente seleccionado y mostrar nombre completo
  let patientFullName = ''
  let pacienteObj = null
  // Buscar en el asilo seleccionado primero (más eficiente)
  const pacientesList = pacientesPorAsilo[form.asilo] || []
  pacienteObj = pacientesList.find((p) => p.PatientID == form.paciente || p.value == form.paciente)
  // Si no se encuentra, buscar en todos los asilos (fallback)
  if (!pacienteObj) {
    for (const key in pacientesPorAsilo) {
      const found = pacientesPorAsilo[key].find(
        (p) => p.PatientID == form.paciente || p.value == form.paciente,
      )
      if (found) {
        pacienteObj = found
        break
      }
    }
  }
  if (pacienteObj && typeof pacienteObj === 'object') {
    patientFullName = `${pacienteObj.FirstName || ''} ${pacienteObj.LastName || ''}`.trim()
  } else if (typeof form.paciente === 'object' && form.paciente !== null) {
    // Si por alguna razón el v-model es un objeto
    patientFullName = `${form.paciente.FirstName || ''} ${form.paciente.LastName || ''}`.trim()
  } else {
    patientFullName = String(form.paciente)
  }

  // Unidades y formato
  const presion = form.presion ? `${form.presion} mmHg` : ''
  const respiracion = form.respiracion ? `${form.respiracion} breaths/min` : ''
  const temperatura = form.temperatura ? `${form.temperatura} °F` : ''
  const pulso = form.pulso ? `${form.pulso} bpm` : ''
  // En la función enviarFormulario, reemplaza la obtención de oxigeno:
  let oxigeno = ''
  if (form.oxigeno) {
    let spo2Label = ''
    if (hypercapnic.value) {
      const opt = spo2OptionsHypercapnic.find((o) => o.value === form.oxigeno)
      spo2Label = opt ? opt.label : form.oxigeno
    } else {
      const opt = spo2OptionsNormal.find((o) => o.value === form.oxigeno)
      spo2Label = opt ? opt.label : form.oxigeno
    }
    oxigeno = spo2Label
    if (oxigenoTipo.value) {
      const tipoLabel =
        (hypercapnic.value ? oxigenoTipoOptionsHypercapnic : oxigenoTipoOptionsNormal).find(
          (o) => o.value === oxigenoTipo.value,
        )?.label || oxigenoTipo.value
      oxigeno += ` (${tipoLabel})`
    }
  }

  // NEWS2
  const news2Score = news2Result.value?.total ?? ''
  let news2Rec = news2Result.value?.recommendation ?? ''
  // Translate NEWS2 recommendation to English
  if (news2Rec) {
    if (/Escalada urgente/i.test(news2Rec)) {
      news2Rec = 'Urgent escalation: immediate clinical review.'
    } else if (/Monitorización frecuente/i.test(news2Rec)) {
      news2Rec = 'Frequent monitoring: consider clinical review.'
    } else if (/Monitorización estándar/i.test(news2Rec)) {
      news2Rec = 'Standard monitoring.'
    } else if (/Monitorización incrementada/i.test(news2Rec)) {
      news2Rec = 'Increased monitoring: consider escalation.'
    }
  }

  const mensaje = `Post-acute care report\nFacility: ${facilityName}\nPatient: ${patientFullName}\nRoom: ${form.cuarto}\nAge: ${form.edad}\nBlood pressure: ${presion}\nRespiratory rate: ${respiracion}\nTemperature: ${temperatura}\nPulse: ${pulso}\nOxygen: ${oxigeno}\nReason of the call: ${form.razonLlamada || ''}\nNEWS2: ${news2Score}\nRecommendation: ${news2Rec}`
  try {
    const res = await fetch(`${apiUrl}/send-whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: numeroEnfermera,
        message: mensaje,
      }),
    })
    const data = await res.json()
    if (data.success) {
      Notify.create({
        type: 'positive',
        position: 'top',
        message: 'Message sent successfully via WhatsApp.',
      })
    } else {
      alert('Error sending message: ' + data.error)
    }
  } catch (err) {
    alert('Connection error with the server.')
  }
}

const concienciaOptions = [
  { label: 'Alert', value: 'alert' },
  { label: 'Disorientation/Agitation', value: 'disorientation' },
]

const translatedRecommendation = computed(() => {
  const rec = news2Result.value?.recommendation
  if (!rec || typeof rec !== 'string') return ''
  if (/Escalada urgente/i.test(rec)) {
    return 'Urgent escalation: immediate clinical review.'
  } else if (/Alerta: avisar al equipo clínico/i.test(rec)) {
    return 'Alert: notify the clinical team.'
  } else if (/Vigilar y repetir evaluación/i.test(rec)) {
    return 'Monitor and repeat assessment.'
  } else if (/Score bajo: monitorización rutinaria/i.test(rec)) {
    return 'Low score: routine monitoring.'
  }
  return rec
})
</script>

<template>
  <q-layout view="lHh Lpr lFf" class="gradient-bg">
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-toolbar-title class="row items-center title-clinico">
          <img
            src="./assets/moxiehealth.jpg"
            alt="Logo clínico"
            style="
              height: 38px;
              width: auto;
              margin-right: 12px;
              border-radius: 8px;
              box-shadow: 0 2px 8px #0001;
              background: #fff6;
            "
          />
          The Moxie Way
        </q-toolbar-title>
        <q-space />
        <q-btn
          dense
          label="Facility"
          icon="local_hospital"
          @click="agregarAsilo"
          class="q-mr-sm q-ml-sm"
          color="primary"
        />
        <q-btn
          dense
          label="Patient"
          icon="person_add"
          @click="agregarPaciente"
          class="q-mr-sm"
          color="primary"
        />
      </q-toolbar>
    </q-header>
    <q-page-container>
      <q-page class="q-pa-md flex flex-center bg-grey-2">
        <div style="width: 100%; max-width: 1200px">
          <q-tabs
            v-model="tab"
            class="text-primary q-mb-md"
            align="left"
            dense
            style="max-width: 350px"
            indicator-color="primary"
          >
            <q-tab name="pacientes" label="Patients" icon="people" style="min-width: 120px" />
            <q-tab
              name="asilos"
              label="Facilities"
              icon="local_hospital"
              style="min-width: 120px"
            />
          </q-tabs>
          <q-tab-panels v-model="tab" animated>
            <q-tab-panel name="pacientes">
              <div class="table-responsive no-bg">
                <q-table
                  :rows="pacientesTabla"
                  :columns="[
                    { name: 'FirstName', label: 'First Name', field: 'FirstName', align: 'left' },
                    { name: 'LastName', label: 'Last Name', field: 'LastName', align: 'left' },
                    { name: 'MRN', label: 'MRN', field: 'MRN', align: 'left' },
                    { name: 'Facility', label: 'Facility', field: 'Facility', align: 'left' },
                    { name: 'Room', label: 'Room', field: 'Room', align: 'left' },
                    {
                      name: 'DateOfBirth',
                      label: 'Date of Birth',
                      field: 'DateOfBirth',
                      align: 'left',
                    },
                    {
                      name: 'AdmissionDate',
                      label: 'Admission Date',
                      field: 'AdmissionDate',
                      align: 'left',
                    },
                    {
                      name: 'PatientStatus',
                      label: 'Patient Status',
                      field: 'PatientStatus',
                      align: 'left',
                    },
                    { name: 'actions', label: '', field: 'actions', align: 'center' },
                  ]"
                  row-key="MRN"
                  flat
                  bordered
                  class="unified-table rounded-borders clinical-table"
                  :rows-per-page-options="[5, 10, 20, 50]"
                  dense
                  separator="cell"
                  :virtual-scroll="true"
                >
                  <template v-slot:body-cell-actions="props">
                    <q-btn
                      color="primary"
                      icon="assignment"
                      size="sm"
                      flat
                      @click="abrirAtencionPaciente(props.row)"
                      class="q-mr-xs"
                    />
                    <q-btn
                      color="negative"
                      icon="delete"
                      size="sm"
                      flat
                      @click="confirmDeletePatient(props.row)"
                    />
                  </template>
                </q-table>
              </div>
              <q-dialog v-model="showAtencionDialog">
                <q-card
                  style="max-width: 500px; width: 100%; background: #fff"
                  class="q-pa-md shadow-2 rounded-borders"
                >
                  <q-card-section>
                    <div class="text-h6 text-primary row items-center">
                      <q-icon name="assignment" class="q-mr-sm" /> Post-acute care report
                    </div>
                  </q-card-section>
                  <q-card-section>
                    <q-form @submit.prevent="enviarFormulario">
                      <q-select
                        filled
                        v-model="form.asilo"
                        :options="asilos"
                        label="Select facility"
                        emit-value
                        map-options
                        option-label="Name"
                        option-value="FacilityID"
                        class="q-mb-md"
                      />
                      <q-select
                        filled
                        v-model="form.paciente"
                        :options="pacientes"
                        label="Select patient"
                        emit-value
                        map-options
                        option-label="FirstName"
                        option-value="PatientID"
                        class="q-mb-md"
                        :disable="!form.asilo"
                      />
                      <q-input filled v-model="form.cuarto" label="Room" class="q-mb-md" />
                      <q-input
                        filled
                        v-model="form.edad"
                        label="Age"
                        type="number"
                        class="q-mb-md"
                      />
                      <q-input
                        filled
                        v-model="form.presion"
                        label="Blood pressure"
                        placeholder="e.g. 97/63, 100/80, 120/80"
                        suffix="mmHg"
                        class="q-mb-md"
                      />
                      <q-input
                        filled
                        v-model="form.respiracion"
                        label="Respiratory rate"
                        type="number"
                        suffix="breaths/min"
                        class="q-mb-md"
                      />
                      <q-input
                        filled
                        v-model="form.temperatura"
                        label="Temperature"
                        type="number"
                        suffix="°F"
                        class="q-mb-md"
                      />
                      <q-input
                        filled
                        v-model="form.pulso"
                        label="Pulse"
                        mask="###"
                        placeholder="e.g. 80"
                        suffix="bpm"
                        class="q-mb-md"
                      />
                      <q-toggle
                        v-model="hypercapnic"
                        label="Hypercapnic respiratory failure?"
                        class="q-mb-md"
                        left-label
                      />
                      <div class="row q-col-gutter-xs q-mb-md">
                        <div class="col-7">
                          <q-select
                            filled
                            v-model="form.oxigeno"
                            :options="hypercapnic ? spo2OptionsHypercapnic : spo2OptionsNormal"
                            label="SpO₂"
                            emit-value
                            map-options
                          />
                        </div>
                        <div class="col-5">
                          <q-select
                            filled
                            v-model="oxigenoTipo"
                            :options="
                              hypercapnic ? oxigenoTipoOptionsHypercapnic : oxigenoTipoOptionsNormal
                            "
                            label="Type"
                            emit-value
                            map-options
                          />
                        </div>
                      </div>
                      <q-select
                        filled
                        v-model="form.conciencia"
                        :options="concienciaOptions"
                        label="Consciousness"
                        emit-value
                        map-options
                        class="q-mb-md"
                      />
                      <q-input
                        filled
                        v-model="form.razonLlamada"
                        label="Reason of the call"
                        class="q-mb-md"
                      />
                      <q-btn
                        label="Calculate NEWS2"
                        color="secondary"
                        class="form-btn q-mb-sm full-width"
                        @click="calcularNEWS2Form"
                        icon="calculate"
                      />
                      <div v-if="news2Result">
                        <q-banner dense class="bg-grey-2 text-dark q-mb-md">
                          <div><b>NEWS2 Score:</b> {{ news2Result.total }}</div>
                          <div v-if="translatedRecommendation">
                            <b>Recommendation:</b> {{ translatedRecommendation }}
                          </div>
                        </q-banner>
                      </div>
                      <q-btn
                        type="submit"
                        label="Send"
                        color="primary"
                        class="form-btn full-width"
                        :disable="!form.asilo || !form.paciente"
                        icon="send"
                      />
                    </q-form>
                  </q-card-section>
                </q-card>
              </q-dialog>
              <q-dialog v-model="showDeleteDialog">
                <q-card>
                  <q-card-section>
                    <div class="text-h6">Do you want to delete this patient?</div>
                  </q-card-section>
                  <q-card-actions align="right">
                    <q-btn
                      flat
                      label="Cancel"
                      color="primary"
                      v-close-popup
                      @click="showDeleteDialog = false"
                    />
                    <q-btn flat label="Delete" color="negative" @click="deletePatient" />
                  </q-card-actions>
                </q-card>
              </q-dialog>
            </q-tab-panel>
            <q-tab-panel name="asilos">
              <div class="table-responsive no-bg">
                <q-table
                  :rows="asilos"
                  :columns="[
                    { name: 'Name', label: 'Name', field: 'Name', align: 'left' },
                    { name: 'Address', label: 'Address', field: 'Address', align: 'left' },
                    {
                      name: 'PhoneNumber',
                      label: 'Phone Number',
                      field: 'PhoneNumber',
                      align: 'left',
                    },
                    { name: 'Email', label: 'Email', field: 'Email', align: 'left' },
                    { name: 'Capacity', label: 'Capacity', field: 'Capacity', align: 'left' },
                    {
                      name: 'OpeningDate',
                      label: 'Opening Date',
                      field: 'OpeningDate',
                      align: 'left',
                    },
                    { name: 'actions', label: '', field: 'actions', align: 'center' },
                  ]"
                  row-key="FacilityID"
                  flat
                  bordered
                  class="unified-table rounded-borders clinical-table"
                  :rows-per-page-options="[5, 10, 20, 50]"
                  dense
                  separator="cell"
                  :virtual-scroll="true"
                >
                  <template v-slot:body-cell-actions="props">
                    <q-btn
                      color="negative"
                      icon="delete"
                      size="sm"
                      flat
                      @click="confirmDeleteFacility(props.row)"
                    />
                  </template>
                </q-table>
              </div>
              <q-dialog v-model="showDeleteFacilityDialog">
                <q-card>
                  <q-card-section>
                    <div class="text-h6">¿Deseas eliminar este asilo?</div>
                  </q-card-section>
                  <q-card-actions align="right">
                    <q-btn
                      flat
                      label="Cancelar"
                      color="primary"
                      v-close-popup
                      @click="showDeleteFacilityDialog = false"
                    />
                    <q-btn flat label="Eliminar" color="negative" @click="deleteFacility" />
                  </q-card-actions>
                </q-card>
              </q-dialog>
            </q-tab-panel>
          </q-tab-panels>
        </div>
      </q-page>
    </q-page-container>
  </q-layout>
  <q-dialog v-model="showAsiloDialog">
    <q-card
      style="max-width: 500px; width: 100%; background: #fff"
      class="q-pa-md shadow-2 rounded-borders"
    >
      <q-card-section>
        <div class="text-h6 text-primary row items-center">
          <q-icon name="local_hospital" class="q-mr-sm" /> Add Facility
        </div>
      </q-card-section>
      <q-card-section>
        <q-form @submit.prevent="guardarAsilo">
          <q-input v-model="nuevoAsilo.Name" label="Name" class="q-mb-md" filled />
          <q-input v-model="nuevoAsilo.Address" label="Address" class="q-mb-md" filled />
          <q-input v-model="nuevoAsilo.PhoneNumber" label="Phone Number" class="q-mb-md" filled />
          <q-input v-model="nuevoAsilo.Email" label="Email" type="email" class="q-mb-md" filled />
          <q-input
            v-model="nuevoAsilo.Capacity"
            label="Capacity"
            type="number"
            class="q-mb-md"
            filled
          />
          <q-input
            v-model="nuevoAsilo.OpeningDate"
            label="Opening Date"
            type="date"
            class="q-mb-md"
            filled
          />
          <q-card-actions align="right" class="form-btn-actions">
            <q-btn
              flat
              label="Cancel"
              color="secondary"
              class="form-btn"
              v-close-popup
              @click="showAsiloDialog = false"
            />
            <q-btn label="Save" color="primary" class="form-btn" type="submit" />
          </q-card-actions>
        </q-form>
      </q-card-section>
    </q-card>
  </q-dialog>
  <q-dialog v-model="showPacienteDialog">
    <q-card
      style="max-width: 500px; width: 100%; background: #fff"
      class="q-pa-md shadow-2 rounded-borders"
    >
      <q-card-section>
        <div class="text-h6 text-primary row items-center">
          <q-icon name="person_add" class="q-mr-sm" /> Add Patient
        </div>
      </q-card-section>
      <q-card-section>
        <q-form @submit.prevent="guardarPaciente">
          <q-select
            v-model="nuevoPaciente.FacilityID"
            :options="asilos"
            label="Facility"
            emit-value
            map-options
            option-label="Name"
            option-value="FacilityID"
            class="q-mb-md"
            filled
          />
          <q-input v-model="nuevoPaciente.FirstName" label="First Name" class="q-mb-md" filled />
          <q-input v-model="nuevoPaciente.LastName" label="Last Name" class="q-mb-md" filled />
          <q-input v-model="nuevoPaciente.MRN" label="MRN" class="q-mb-md" filled />
          <q-input
            v-model="nuevoPaciente.DateOfBirth"
            label="Date of Birth"
            type="date"
            class="q-mb-md"
            filled
          />
          <q-input
            v-model="nuevoPaciente.CodeStatus"
            label="Code Status"
            type="number"
            class="q-mb-md"
            filled
          />
          <q-select
            v-model="nuevoPaciente.Room"
            :options="['101', '102', '103', '104', '105', '201', '202', '203', '204', '205']"
            label="Room"
            emit-value
            map-options
            class="q-mb-md"
            filled
          />
          <q-input
            v-model="nuevoPaciente.AdmissionDate"
            label="Admission Date"
            type="date"
            class="q-mb-md"
            filled
          />
          <q-select
            v-model="nuevoPaciente.PatientStatus"
            :options="[
              { label: 'Active', value: 'Active' },
              { label: 'Discharged', value: 'Discharged' },
            ]"
            label="Patient Status"
            emit-value
            map-options
            class="q-mb-md"
            filled
          />
          <q-card-actions align="right" class="form-btn-actions">
            <q-btn
              flat
              label="Cancel"
              color="secondary"
              class="form-btn"
              v-close-popup
              @click="showPacienteDialog = false"
            />
            <q-btn label="Save" color="primary" class="form-btn" type="submit" />
          </q-card-actions>
        </q-form>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<style scoped>
:root {
  --color-primary: #7c3aed;
  --color-secondary: #00b4d8;
}
.gradient-bg {
  min-height: 100vh;
  background: linear-gradient(135deg, #6d28d9 0%, #00b4d8 100%);
}
.bg-grey-1 {
  background: #fff !important;
}
.bg-grey-2 {
  background: rgba(241, 243, 246, 0.85) !important;
}
.title-clinico {
  font-family: 'Montserrat', 'Roboto', Arial, Helvetica, sans-serif;
  font-weight: 700;
  font-size: 2.1rem;
  letter-spacing: 0.5px;
  color: #fff;
  text-shadow: 0 2px 8px #0002;
  text-transform: uppercase;
  display: flex;
  align-items: center;
  gap: 10px;
}
.table-responsive {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 18px;
}
.clinical-table .q-table__container {
  border-radius: 14px;
  overflow: hidden;
  border: none !important;
}
.clinical-table .q-table__thead th {
  background: #e3d7fa;
  color: #6a4fb3;
  font-weight: 600;
  font-size: 1.05em;
  border-bottom: 1px solid #ede7f6;
  padding: 12px 8px;
}
.clinical-table .q-table__tbody td {
  background: rgba(255, 255, 255, 0.95);
  border-bottom: 1px solid #f6f7fa;
  padding: 10px 8px;
  font-size: 0.98em;
  border-radius: 6px;
  transition: background 0.2s;
}
.clinical-table .q-table__tbody tr:nth-child(even) td {
  background: #f8fafb;
}
.clinical-table .q-table__tbody tr:hover td {
  background: #e3f2fd !important;
}
.clinical-table .q-table__bottom,
.clinical-table .q-table__top {
  border-radius: 0 0 14px 14px;
  border: none !important;
}
.clinical-table .q-table__middle,
.clinical-table .q-table__bottom,
.clinical-table .q-table__top {
  background: transparent;
  border: none !important;
}
.clinical-table .q-table__separator,
.clinical-table .q-table__container,
.clinical-table .q-table__grid {
  border: none !important;
}
.q-card-section {
  border-radius: 8px;
}
.q-mb-md {
  margin-bottom: 18px !important;
}
.q-pa-md {
  padding: 18px !important;
}
.rounded-borders {
  border-radius: 12px !important;
}
.shadow-1 {
  box-shadow: 0 2px 8px 0 rgba(0, 0, 0, 0.07);
}
.shadow-2 {
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.1);
}
.full-width {
  width: 100%;
}
.text-primary {
  color: var(--color-primary) !important;
}
.bg-primary {
  background: var(--color-primary) !important;
}
.bg-secondary {
  background: var(--color-secondary) !important;
}
.q-btn[color='primary'] {
  background: var(--color-primary) !important;
  color: #fff !important;
  border-color: var(--color-primary) !important;
}
.q-btn[color='secondary'] {
  background: var(--color-secondary) !important;
  color: #fff !important;
  border-color: var(--color-secondary) !important;
}
.q-btn[color='primary'][outline],
.q-btn[color='secondary'][outline] {
  background: transparent !important;
  color: var(--color-primary) !important;
  border: 1.5px solid var(--color-primary) !important;
}
.q-btn[color='secondary'][outline] {
  color: var(--color-secondary) !important;
  border-color: var(--color-secondary) !important;
}
.form-btn-actions {
  margin-top: 12px;
  gap: 16px;
  display: flex;
  justify-content: flex-end;
}
.form-btn {
  min-width: 110px;
  font-size: 1.08rem;
  font-weight: 600;
  border-radius: 8px;
  box-shadow: 0 2px 8px 0 rgba(124, 58, 237, 0.1);
  padding: 14px 0;
  letter-spacing: 0.5px;
  margin-top: 18px;
  margin-bottom: 0;
  background: #4b2997 !important; /* morado oscuro para contraste */
  color: #fff !important;
  border: 2px solid #4b2997;
  transition:
    box-shadow 0.2s,
    background 0.2s,
    border 0.2s;
  display: block;
}
.form-btn.q-btn--secondary,
.form-btn[color='secondary'],
.form-btn[data-color='secondary'] {
  background: #005a8d !important; /* azul MUY oscuro para máximo contraste */
  color: #fff !important;
  border: 2px solid #005a8d !important;
  font-weight: 700 !important;
  text-shadow:
    0 1px 4px #0008,
    0 0px 1px #0006 !important;
}
.form-btn:active {
  box-shadow: 0 4px 16px 0 rgba(124, 58, 237, 0.18);
}
.q-input__label,
.q-field__label,
.q-select__label {
  color: #222 !important;
  font-weight: 600;
  font-size: 1.01rem;
  letter-spacing: 0.1px;
}
.q-field--filled .q-field__control,
.q-field--filled .q-field__native,
.q-field--filled .q-field__marginal,
.q-field--filled .q-field__append,
.q-field--filled .q-field__prepend,
.q-field__label,
.q-field__control,
.q-field__native,
.q-field__marginal,
.q-field__append,
.q-field__prepend {
  background: #fff !important;
  color: #222 !important;
}
.q-field__control,
.q-field__native,
.q-select__dropdown-icon {
  color: #222 !important;
}
.q-field__bottom,
.q-field__messages,
.q-field__counter {
  color: #222 !important;
}
.q-toggle__label {
  color: #222 !important;
  font-weight: 600;
}
.q-field__label,
.q-field__native,
.q-field__control,
.q-field__marginal,
.q-field__append,
.q-field__prepend,
.q-select__label,
.q-select__dropdown-icon,
.q-field__bottom,
.q-field__messages,
.q-field__counter,
.q-toggle__label {
  color: #222 !important;
  background: transparent !important;
}
</style>

<style scoped>
.no-bg {
  background: transparent !important;
  box-shadow: none !important;
}
/* Unify table background with the rest of the app */
.unified-table .q-table__container,
.unified-table .q-table__thead th,
.unified-table .q-table__tbody td {
  background: transparent !important;
  color: #222 !important;
}
.unified-table .q-table__tbody tr:nth-child(even) td {
  background: rgba(255, 255, 255, 0.07) !important;
}
.unified-table .q-table__tbody tr:hover td {
  background: #e3f2fd !important;
}
</style>

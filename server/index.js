import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import twilio from 'twilio'
import db, { insertFacility, insertPatient } from './db.js'

dotenv.config()
const app = express()
app.use(cors())
app.use(express.json())

// Endpoint para eliminar un paciente por PatientID
app.delete('/patient/:id', (req, res) => {
  try {
    const stmt = db.prepare('DELETE FROM Patient WHERE PatientID = ?')
    const result = stmt.run(req.params.id)
    if (result.changes > 0) {
      res.json({ success: true })
    } else {
      res.status(404).json({ success: false, error: 'Patient not found' })
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Endpoint para eliminar un asilo por FacilityID
app.delete('/facility/:id', (req, res) => {
  try {
    const stmt = db.prepare('DELETE FROM Facility WHERE FacilityID = ?')
    const result = stmt.run(req.params.id)
    if (result.changes > 0) {
      res.json({ success: true })
    } else {
      res.status(404).json({ success: false, error: 'Facility not found' })
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Endpoint para obtener todos los asilos (Facility)
app.get('/facilities', (req, res) => {
  try {
    const facilities = db.prepare('SELECT * FROM Facility').all()
    res.json({ success: true, facilities })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Endpoint para obtener todos los pacientes (Patient)
app.get('/patients', (req, res) => {
  try {
    const patients = db.prepare('SELECT * FROM Patient').all()
    res.json({ success: true, patients })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

app.post('/facility', (req, res) => {
  try {
    const result = insertFacility(req.body)
    res.json({ success: true, FacilityID: result.lastInsertRowid })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

app.post('/patient', (req, res) => {
  try {
    const result = insertPatient(req.body)
    res.json({ success: true, PatientID: result.lastInsertRowid })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

const accountSid = process.env.TWILIO_ACCOUNT_SID
const authToken = process.env.TWILIO_AUTH_TOKEN
const fromWhatsapp = process.env.TWILIO_WHATSAPP_FROM
const client = twilio(accountSid, authToken)

app.post('/send-whatsapp', async (req, res) => {
  const { to, message } = req.body
  try {
    // Enviar WhatsApp
    const response = await client.messages.create({
      body: message,
      from: `whatsapp:${fromWhatsapp}`,
      to: `whatsapp:${to}`,
    })
    res.json({ success: true, sid: response.sid })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})

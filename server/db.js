import Database from 'better-sqlite3'

const db = new Database('pacientes.db')

const createTables = () => {
  db.prepare(
    `CREATE TABLE IF NOT EXISTS Patient (
    PatientID INTEGER PRIMARY KEY AUTOINCREMENT,
    FirstName TEXT NOT NULL,
    LastName TEXT NOT NULL,
    MRN INTEGER UNIQUE NOT NULL,
    DateOfBirth DATE,
    CodeStatus INTEGER,
    FacilityID INTEGER,
    Room TEXT CHECK(Room IN ('101', '102', '103', '104', '105', '201', '202', '203', '204', '205')),
    AdmissionDate DATE,
    PatientStatus TEXT CHECK(PatientStatus IN ('Active', 'Discharged')),
    FOREIGN KEY (FacilityID) REFERENCES Facility(FacilityID)
  )`,
  ).run()

  db.prepare(
    `CREATE TABLE IF NOT EXISTS Facility (
    FacilityID INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Address TEXT,
    PhoneNumber TEXT,
    Email TEXT,
    Capacity INTEGER,
    OpeningDate DATE,
    FacilityType TEXT
  )`,
  ).run()
}

createTables()

export function insertFacility({
  Name,
  Address = '',
  PhoneNumber = '',
  Email = '',
  Capacity = null,
  OpeningDate = null,
  FacilityType = null,
}) {
  return db
    .prepare(
      `
    INSERT INTO Facility (Name, Address, PhoneNumber, Email, Capacity, OpeningDate, FacilityType)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `,
    )
    .run(Name, Address, PhoneNumber, Email, Capacity, OpeningDate, FacilityType)
}

export function insertPatient({
  FirstName,
  LastName,
  MRN,
  DateOfBirth = null,
  CodeStatus = null,
  FacilityID = null,
  Room = null,
  AdmissionDate = null,
  PatientStatus = null,
}) {
  return db
    .prepare(
      `
  INSERT INTO Patient (FirstName, LastName, MRN, DateOfBirth, CodeStatus, FacilityID, Room, AdmissionDate, PatientStatus)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
    )
    .run(
      FirstName,
      LastName,
      MRN,
      DateOfBirth,
      CodeStatus,
      FacilityID,
      Room,
      AdmissionDate,
      PatientStatus,
    )
}

export default db

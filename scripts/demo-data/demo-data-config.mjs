export const DEMO_PROJECT_ID = 'demo-smart-hospital-gaza'
export const DEMO_SEED_TAG = 'SMART_HOSPITAL_DEMO_DATA_V1'
export const DEMO_SEED_VERSION = 1

export const presentationAccounts = {
  admin: {
    email: 'admin.demo@smart-hospital.local',
  },
  doctor: {
    email: 'doctor.demo@smart-hospital.local',
  },
  nurse: {
    email: 'nurse.demo@smart-hospital.local',
  },
}

const syntheticPassword = (role) =>
  `Demo${role[0].toUpperCase()}${role.slice(1)}!2026`

export const demoUsers = [
  [
    'admin-demo-01',
    'admin.demo@smart-hospital.local',
    'Avery Morgan',
    'admin',
    true,
  ],
  [
    'admin-demo-02',
    'admin.backup@smart-hospital.local',
    'Jordan Ellis',
    'admin',
    true,
  ],
  [
    'doctor-demo-01',
    'doctor.demo@smart-hospital.local',
    'Dr. Daniel Kareem',
    'doctor',
    true,
  ],
  [
    'doctor-demo-02',
    'doctor.lina@smart-hospital.local',
    'Dr. Lina Nasser',
    'doctor',
    true,
  ],
  [
    'doctor-demo-03',
    'doctor.adam@smart-hospital.local',
    'Dr. Adam Qasem',
    'doctor',
    true,
  ],
  [
    'doctor-demo-04',
    'doctor.sarah@smart-hospital.local',
    'Dr. Sarah Hamed',
    'doctor',
    true,
  ],
  [
    'doctor-demo-05',
    'doctor.inactive@smart-hospital.local',
    'Dr. Rowan Pierce',
    'doctor',
    false,
  ],
  [
    'nurse-demo-01',
    'nurse.demo@smart-hospital.local',
    'Nurse Maya Khalil',
    'nurse',
    true,
  ],
  [
    'nurse-demo-02',
    'nurse.omar@smart-hospital.local',
    'Nurse Omar Saeed',
    'nurse',
    true,
  ],
  [
    'nurse-demo-03',
    'nurse.noor@smart-hospital.local',
    'Nurse Noor Patel',
    'nurse',
    true,
  ],
  [
    'nurse-demo-04',
    'nurse.ella@smart-hospital.local',
    'Nurse Ella Monroe',
    'nurse',
    true,
  ],
  [
    'nurse-demo-05',
    'nurse.ian@smart-hospital.local',
    'Nurse Ian Brooks',
    'nurse',
    true,
  ],
  [
    'nurse-demo-06',
    'nurse.zara@smart-hospital.local',
    'Nurse Zara Quinn',
    'nurse',
    true,
  ],
  [
    'nurse-demo-07',
    'nurse.inactive@smart-hospital.local',
    'Nurse Robin Vale',
    'nurse',
    false,
  ],
].map(([id, email, displayName, role, active]) => ({
  id,
  email,
  displayName,
  role,
  active,
  password: syntheticPassword(role),
}))

const patientNames = [
  'Alden Rivera',
  'Mira Bennett',
  'Theo Carson',
  'Leila Ford',
  'Jonah Sutton',
  'Elena Park',
  'Micah Rowan',
  'Iris Coleman',
  'Nolan Avery',
  'Tessa Lane',
  'Evan Hart',
  'Clara Wynn',
  'Rory Blake',
  'Sienna Moss',
  'Caleb North',
  'Amara Stone',
  'Finn Gray',
  'Lydia Cross',
  'Owen Reed',
  'Nadia West',
  'Miles Ray',
  'Cora Bell',
  'Julian Vale',
  'Esme Frost',
]

const wards = [
  'ICU A',
  'ICU B',
  'Emergency Observation',
  'Internal Medicine',
  'Cardiac Monitoring',
  'Surgical Recovery',
]

export const demoPatients = patientNames.map((name, index) => {
  const number = 101 + index
  const status =
    index < 8
      ? 'admitted'
      : index < 14
        ? 'stable'
        : index < 16
          ? 'critical'
          : index < 22
            ? 'discharged'
            : 'archived'
  return {
    id: `demo-patient-${String(number)}`,
    syntheticPatientCode: `SYN-${String(number).padStart(6, '0')}`,
    displayName: `Synthetic ${name}`,
    ageBand: index % 5 === 0 ? 'senior' : 'adult',
    ward:
      index >= 8 && index < 11
        ? 'Emergency Observation'
        : wards[index % wards.length],
    bedNumber: `${String.fromCharCode(65 + (index % 6))}-${String((index % 8) + 1).padStart(2, '0')}`,
    status,
    cohort:
      index < 9
        ? 'stable'
        : index < 12
          ? 'observation'
          : index < 14
            ? 'active-alert'
            : index < 16
              ? 'recovery'
              : 'historical',
  }
})

export const simulationModes = [
  'normal',
  'fever',
  'low_oxygen',
  'tachycardia',
  'bradycardia',
  'hypertension',
  'hypotension',
  'mixed_critical',
  'random',
]

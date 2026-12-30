import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';
import Student from '../models/Student.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';

function daysFromNowUtc(days, hourIst = 10, minuteIst = 0) {
  const now = new Date();
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + days,
      hourIst - 5,
      minuteIst - 30,
      0,
      0
    )
  );
}

export async function seedDatabase({ clearExisting = true } = {}) {
  if (clearExisting) {
    await Promise.all([
      Registration.deleteMany({}),
      Event.deleteMany({}),
      Student.deleteMany({}),
      Admin.deleteMany({}),
    ]);
  }

  const adminPasswordHash = await bcrypt.hash('Admin@1234', 12);
  const studentPasswordHash = await bcrypt.hash('Student@1234', 12);

  const admin = await Admin.create({
    name: 'Dr. Kavitha Raman',
    email: 'admin@mailamengg.edu',
    passwordHash: adminPasswordHash,
  });

  const students = await Student.insertMany([
    {
      name: 'Arjun Karthik',
      email: 'arjun.cse@mailamengg.edu',
      passwordHash: studentPasswordHash,
      department: 'CSE',
      year: '3rd Year',
    },
    {
      name: 'Priya Dharshini',
      email: 'priya.ece@mailamengg.edu',
      passwordHash: studentPasswordHash,
      department: 'ECE',
      year: '2nd Year',
    },
  ]);

  const eventsData = [
    // 1. Symposium (2 events)
    {
      name: 'MEC National Tech Symposium 2027',
      category: 'Symposium',
      description:
        'Annual flagship technical symposium hosted by Mailam Engineering College featuring keynote talks, paper presentations, and project expos across emerging engineering domains.',
      requirements: 'Valid college ID card, abstract PDF (max 2 pages) for paper presenters.',
      startAt: daysFromNowUtc(14, 9, 30),
      registrationDeadline: daysFromNowUtc(12, 18, 0),
      venue: 'Main Auditorium, Block A',
      capacity: 150,
      seatsTaken: 42,
      imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 3,
      allowCancellation: true,
    },
    {
      name: 'Future Mobility & EV Conclave',
      category: 'Symposium',
      description:
        'Industry-academia symposium exploring electric vehicle powertrains, battery management systems, and smart charging infrastructure.',
      requirements: 'Open to all engineering branches; bring notebook for technical sessions.',
      startAt: daysFromNowUtc(20, 10, 0),
      registrationDeadline: daysFromNowUtc(18, 17, 0),
      venue: 'Mechanical Seminar Hall',
      capacity: 100,
      seatsTaken: 18,
      imageUrl: 'https://images.unsplash.com/photo-1591115765373-5207764f72e7?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: false,
      maxTeamSize: 1,
      allowCancellation: true,
    },

    // 2. Workshop (2 events — includes 1 FULL event)
    {
      name: 'Full-Stack MERN & Cloud Deployment Lab',
      category: 'Workshop',
      description:
        'Hands-on 6-hour intensive workshop covering MongoDB schema design, REST API security, React state patterns, and cloud deployment.',
      requirements: 'Personal laptop with Node.js 20+ and VS Code installed.',
      startAt: daysFromNowUtc(7, 9, 30),
      registrationDeadline: daysFromNowUtc(5, 20, 0),
      venue: 'CSE Innovation Lab 2',
      capacity: 40,
      seatsTaken: 40,
      imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: false,
      maxTeamSize: 1,
      allowCancellation: false,
    },
    {
      name: 'Embedded IoT & Edge AI Bootcamp',
      category: 'Workshop',
      description:
        'Build and program ESP32 sensor nodes with MQTT telemetry and lightweight TinyML anomaly detection.',
      requirements: 'Basic C/Python knowledge; hardware kits provided in teams of two.',
      startAt: daysFromNowUtc(16, 10, 0),
      registrationDeadline: daysFromNowUtc(14, 18, 0),
      venue: 'ECE Embedded Systems Lab',
      capacity: 50,
      seatsTaken: 21,
      imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 2,
      allowCancellation: true,
    },

    // 3. Hackathon (2 events)
    {
      name: 'Mailam 24-Hour Smart Campus Hackathon',
      category: 'Hackathon',
      description:
        'Build working prototypes solving campus sustainability, student productivity, or smart energy challenges in 24 hours.',
      requirements: 'Teams of 2 to 4 students; laptops, chargers, and college ID mandatory.',
      startAt: daysFromNowUtc(25, 9, 0),
      registrationDeadline: daysFromNowUtc(22, 23, 59),
      venue: 'Central Innovation Center',
      capacity: 80,
      seatsTaken: 36,
      imageUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 4,
      allowCancellation: true,
    },
    {
      name: 'AI for Rural Healthcare Sprint',
      category: 'Hackathon',
      description:
        '12-hour rapid prototyping hackathon focused on multilingual triage assistants and offline-first diagnostic tools.',
      requirements: 'Teams of 2-3; bring your own laptop.',
      startAt: daysFromNowUtc(30, 8, 30),
      registrationDeadline: daysFromNowUtc(27, 18, 0),
      venue: 'AI & DS Studio, Block C',
      capacity: 60,
      seatsTaken: 12,
      imageUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 3,
      allowCancellation: true,
    },

    // 4. Coding Competition (2 events — includes 1 PASSED DEADLINE event)
    {
      name: 'CodeSprint Winter Qualifier',
      category: 'Coding Competition',
      description:
        'Timed algorithmic programming contest with 6 data structures and graph optimization problems.',
      requirements: 'Individual participation; C++, Java, or Python supported.',
      startAt: daysFromNowUtc(2, 14, 0),
      registrationDeadline: daysFromNowUtc(-1, 18, 0),
      venue: 'Programming Lab 1',
      capacity: 90,
      seatsTaken: 64,
      imageUrl: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: false,
      maxTeamSize: 1,
      allowCancellation: false,
    },
    {
      name: 'Debug & Refactor Arena',
      category: 'Coding Competition',
      description:
        'Find subtle concurrency, memory, and logic bugs across legacy JavaScript and Python codebases under time pressure.',
      requirements: 'Individual entry; familiarity with Git and unit testing.',
      startAt: daysFromNowUtc(11, 11, 0),
      registrationDeadline: daysFromNowUtc(9, 17, 0),
      venue: 'IT Computing Center',
      capacity: 75,
      seatsTaken: 29,
      imageUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: false,
      maxTeamSize: 1,
      allowCancellation: true,
    },

    // 5. Cultural Program (2 events)
    {
      name: 'Rhythms of Mailam Cultural Night',
      category: 'Cultural Program',
      description:
        'An evening of classical fusion, contemporary dance, acoustic bands, and student theatre performances.',
      requirements: 'Submit audio track MP3 48 hours prior for stage performances.',
      startAt: daysFromNowUtc(19, 17, 30),
      registrationDeadline: daysFromNowUtc(16, 18, 0),
      venue: 'Open Air Amphitheatre',
      capacity: 300,
      seatsTaken: 145,
      imageUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 8,
      allowCancellation: true,
    },
    {
      name: 'Campus Photography & Short Film Fest',
      category: 'Cultural Program',
      description:
        'Showcase original campus photography series and 5-minute short films judged by visiting filmmakers.',
      requirements: 'Original work shot on DSLR or mobile; max 1 entry per team.',
      startAt: daysFromNowUtc(23, 14, 0),
      registrationDeadline: daysFromNowUtc(20, 18, 0),
      venue: 'Media Screening Hall',
      capacity: 120,
      seatsTaken: 33,
      imageUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 4,
      allowCancellation: true,
    },

    // 6. Technical Events (2 events)
    {
      name: 'RoboMaze Autonomous Line Follower',
      category: 'Technical Events',
      description:
        'Design and calibrate an autonomous microcontroller bot capable of navigating intersections and sharp loops in record time.',
      requirements: 'Max bot dimension 25x25 cm; battery voltage <= 12V.',
      startAt: daysFromNowUtc(15, 10, 0),
      registrationDeadline: daysFromNowUtc(13, 18, 0),
      venue: 'Robotics Arena, Block B',
      capacity: 45,
      seatsTaken: 19,
      imageUrl: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 3,
      allowCancellation: true,
    },
    {
      name: 'CAD Bridge & Structural Design Challenge',
      category: 'Technical Events',
      description:
        'Model and stress-test a lightweight truss bridge in Fusion 360 / AutoCAD followed by load-to-weight evaluation.',
      requirements: 'Teams of 2; workstation with CAD software provided.',
      startAt: daysFromNowUtc(18, 10, 30),
      registrationDeadline: daysFromNowUtc(15, 18, 0),
      venue: 'Civil & Mech CAD Studio',
      capacity: 60,
      seatsTaken: 22,
      imageUrl: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 2,
      allowCancellation: true,
    },

    // 7. Non-Technical Events (2 events)
    {
      name: 'Campus Quiz Bowl: Science, Tech & Pop',
      category: 'Non-Technical Events',
      description:
        'Fast-paced buzzer quiz spanning general science, Indian tech history, current affairs, and pop culture.',
      requirements: 'Teams of 2; no electronic devices allowed during rounds.',
      startAt: daysFromNowUtc(9, 14, 0),
      registrationDeadline: daysFromNowUtc(7, 18, 0),
      venue: 'Lecture Theatre 3',
      capacity: 100,
      seatsTaken: 44,
      imageUrl: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 2,
      allowCancellation: true,
    },
    {
      name: 'Treasure Hunt: Enigma Campus Trail',
      category: 'Non-Technical Events',
      description:
        'Solve cryptographic riddles and campus landmark clues across Mailam Engineering College in a race against the clock.',
      requirements: 'Teams of 3 to 4; comfortable footwear recommended.',
      startAt: daysFromNowUtc(12, 15, 0),
      registrationDeadline: daysFromNowUtc(10, 18, 0),
      venue: 'Main Quadrangle Lawn',
      capacity: 120,
      seatsTaken: 68,
      imageUrl: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80',
      isTeamEvent: true,
      maxTeamSize: 4,
      allowCancellation: true,
    },
  ];

  const events = await Event.insertMany(eventsData);
  return { admin, students, events };
}

/* STG built-in curriculum database
   Six major subjects for every B.Tech branch and year.

   These are typical subjects taught in Indian engineering colleges. Universities
   differ, so treat them as a starting point: students can edit, remove or add
   subjects in the app. To change this list, edit the arrays below.

   Shape: STG_CURRICULUM.subjects[branchCode][year] -> array of 6 subject names */
window.STG_CURRICULUM = {
  years: ["1st Year", "2nd Year", "3rd Year", "4th Year"],

  branches: [
    { code: "CSE",  name: "Computer Science and Engineering" },
    { code: "AIML", name: "Artificial Intelligence and Machine Learning" },
    { code: "IoT",  name: "Internet of Things" },
    { code: "ISE",  name: "Information Science and Engineering" },
    { code: "CSD",  name: "Computer Science and Design" },
    { code: "EEE",  name: "Electrical and Electronics Engineering" },
    { code: "ECE",  name: "Electronics and Communication Engineering" },
  ],

  subjects: {
    CSE: {
      1: ["Engineering Mathematics", "Engineering Physics", "Programming in C", "Basic Electrical Engineering", "Engineering Graphics", "Communicative English"],
      2: ["Data Structures and Applications", "Discrete Mathematical Structures", "Digital Design and Computer Organization", "Operating Systems", "Design and Analysis of Algorithms", "Database Management Systems"],
      3: ["Computer Networks", "Software Engineering", "Automata Theory and Compiler Design", "Artificial Intelligence", "Cloud Computing", "Web Technologies"],
      4: ["Big Data Analytics", "Cryptography and Network Security", "Distributed Systems", "Deep Learning", "Professional Elective", "Major Project Work"],
    },
    AIML: {
      1: ["Engineering Mathematics", "Engineering Physics", "Python Programming", "Basic Electrical Engineering", "Engineering Graphics", "Communicative English"],
      2: ["Data Structures and Applications", "Discrete Mathematical Structures", "Linear Algebra and Probability", "Python for Data Science", "Design and Analysis of Algorithms", "Database Management Systems"],
      3: ["Machine Learning", "Deep Learning", "Natural Language Processing", "Data Mining", "Computer Networks", "Software Engineering"],
      4: ["Computer Vision", "Reinforcement Learning", "Big Data Analytics", "Generative AI", "Professional Elective", "Major Project Work"],
    },
    IoT: {
      1: ["Engineering Mathematics", "Engineering Physics", "Programming in C", "Basic Electronics", "Engineering Graphics", "Communicative English"],
      2: ["Data Structures and Applications", "Digital Electronics", "Microcontrollers and Embedded Systems", "Sensors and Actuators", "Operating Systems", "Computer Networks"],
      3: ["IoT Architecture and Protocols", "Real-Time Operating Systems", "Wireless Sensor Networks", "Cloud and Edge Computing", "Machine Learning", "Software Engineering"],
      4: ["IoT Security", "Industrial IoT", "Big Data Analytics", "Edge AI", "Professional Elective", "Major Project Work"],
    },
    ISE: {
      1: ["Engineering Mathematics", "Engineering Chemistry", "Programming in C", "Basic Electronics", "Engineering Graphics", "Communicative English"],
      2: ["Data Structures and Applications", "Discrete Mathematical Structures", "Computer Organization", "Operating Systems", "Database Management Systems", "Object Oriented Programming with Java"],
      3: ["Computer Networks", "Software Engineering", "Theory of Computation", "Information and Network Security", "Data Mining", "Web Technologies"],
      4: ["Big Data Analytics", "Cloud Computing", "Information Retrieval", "Software Testing", "Professional Elective", "Major Project Work"],
    },
    CSD: {
      1: ["Engineering Mathematics", "Engineering Physics", "Programming in C", "Design Thinking", "Engineering Graphics", "Communicative English"],
      2: ["Data Structures and Applications", "Discrete Mathematical Structures", "Computer Organization", "Operating Systems", "Database Management Systems", "Fundamentals of Visual Design"],
      3: ["Computer Networks", "Software Engineering", "Human Computer Interaction", "Computer Graphics", "UI and UX Design", "Web Technologies"],
      4: ["Augmented and Virtual Reality", "Game Design and Development", "Interaction Design Studio", "Artificial Intelligence", "Professional Elective", "Major Project Work"],
    },
    EEE: {
      1: ["Engineering Mathematics", "Engineering Physics", "Engineering Chemistry", "Basic Electrical Engineering", "Programming in C", "Engineering Graphics"],
      2: ["Electric Circuit Analysis", "Analog Electronic Circuits", "Digital System Design", "Electrical Machines I", "Electromagnetic Field Theory", "Engineering Mathematics III"],
      3: ["Power Systems Analysis", "Control Systems", "Power Electronics", "Electrical Machines II", "Microcontrollers", "Electrical Measurements and Instrumentation"],
      4: ["Switchgear and Protection", "Power System Operation and Control", "High Voltage Engineering", "Electric Drives", "Renewable Energy Systems", "Major Project Work"],
    },
    ECE: {
      1: ["Engineering Mathematics", "Engineering Physics", "Basic Electronics", "Programming in C", "Engineering Chemistry", "Engineering Graphics"],
      2: ["Network Analysis", "Analog Electronic Circuits", "Digital System Design", "Signals and Systems", "Microcontrollers", "Engineering Mathematics III"],
      3: ["Digital Signal Processing", "Digital Communication", "Electromagnetic Waves", "VLSI Design", "Embedded Systems", "Information Theory and Coding"],
      4: ["Wireless Communication", "Microwaves and Antennas", "Optical Fibre Communication", "Computer Networks", "Professional Elective", "Major Project Work"],
    },
  },
};

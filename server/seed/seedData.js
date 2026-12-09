require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Stream = require('../models/Stream');
const Subject = require('../models/Subject');
const Lesson = require('../models/Lesson');
const Question = require('../models/Question');
const User = require('../models/User');

const seedDatabase = async () => {
  await connectDB();

  console.log('Seeding A/L MCQ Practice Platform database...');

  // 1. Seed Admin User
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@almcq.lk').toLowerCase();
  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = await User.create({
      fullName: process.env.ADMIN_NAME || 'Platform Administrator',
      email: adminEmail,
      password: process.env.ADMIN_PASSWORD || 'Admin@2026!',
      role: 'admin',
      isActive: true,
    });
    console.log(`Created Admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  // 2. Seed 5 Sri Lankan GCE A/L Streams
  const streamDefs = [
    {
      name: 'Biological Science',
      description: 'Biology, Chemistry, Physics & Agricultural Science for Medical & Bio pathways.',
      order: 1,
    },
    {
      name: 'Physical Science',
      description: 'Combined Mathematics, Physics, Chemistry & ICT for Engineering & Tech pathways.',
      order: 2,
    },
    {
      name: 'Commerce',
      description: 'Accounting, Business Studies, Economics & Business Statistics.',
      order: 3,
    },
    {
      name: 'Arts',
      description: 'Political Science, Geography, Economics, Logic & Humanities.',
      order: 4,
    },
    {
      name: 'Technology',
      description: 'Engineering Technology, Bio-Systems Technology, Science for Technology & ICT.',
      order: 5,
    },
  ];

  const streamMap = {};
  for (const sDef of streamDefs) {
    let stream = await Stream.findOne({ name: sDef.name });
    if (!stream) {
      stream = await Stream.create(sDef);
    }
    streamMap[sDef.name] = stream;
  }

  // 3. Seed Subjects per Stream
  const subjectDefs = [
    // Physical Science
    { stream: 'Physical Science', name: 'Physics', code: 'PHY-01', description: 'Mechanics, Oscillations, Fields, Electricity & Modern Physics' },
    { stream: 'Physical Science', name: 'Combined Mathematics', code: 'CMT-10', description: 'Pure Mathematics and Applied Mathematics' },
    { stream: 'Physical Science', name: 'Chemistry', code: 'CHE-02', description: 'Atomic Structure, Bonding, Energetics, Equilibrium & Organic Chemistry' },
    // Biological Science
    { stream: 'Biological Science', name: 'Biology', code: 'BIO-09', description: 'Cellular Biology, Genetics, Physiology & Ecology' },
    { stream: 'Biological Science', name: 'Chemistry', code: 'CHE-02B', description: 'General, Physical, Inorganic & Organic Chemistry' },
    { stream: 'Biological Science', name: 'Physics', code: 'PHY-01B', description: 'Mechanics, Optics, Electricity & Nuclear Physics' },
    // Commerce
    { stream: 'Commerce', name: 'Accounting', code: 'ACC-33', description: 'Financial Accounting, Costing & Partnership Accounts' },
    { stream: 'Commerce', name: 'Business Studies', code: 'BST-32', description: 'Management, Marketing, Finance & Entrepreneurship' },
    { stream: 'Commerce', name: 'Economics', code: 'ECO-21', description: 'Microeconomics, Macroeconomics & International Trade' },
    // Arts
    { stream: 'Arts', name: 'Political Science', code: 'POL-23', description: 'Political Theory, Constitutions & International Relations' },
    { stream: 'Arts', name: 'Geography', code: 'GEO-22', description: 'Physical Geography, Human Geography & Cartography' },
    // Technology
    { stream: 'Technology', name: 'Science for Technology', code: 'SFT-67', description: 'Applied Physics, Chemistry & Mathematics for Technology' },
    { stream: 'Technology', name: 'Engineering Technology', code: 'ET-65', description: 'Mechanical, Electrical & Civil Engineering Fundamentals' },
    { stream: 'Technology', name: 'Information & Communication Technology', code: 'ICT-20', description: 'Computer Systems, Networking, Databases & Programming' },
  ];

  const subjectMap = {};
  for (const subDef of subjectDefs) {
    const streamDoc = streamMap[subDef.stream];
    let subject = await Subject.findOne({ name: subDef.name, stream: streamDoc._id });
    if (!subject) {
      subject = await Subject.create({
        name: subDef.name,
        code: subDef.code,
        stream: streamDoc._id,
        description: subDef.description,
      });
    }
    subjectMap[`${subDef.stream}::${subDef.name}`] = subject;
  }

  // 4. Seed Lessons
  const lessonDefs = [
    { key: 'Physical Science::Physics', title: 'Mechanics & Kinematics', order: 1 },
    { key: 'Physical Science::Physics', title: 'Current Electricity & Circuits', order: 2 },
    { key: 'Physical Science::Combined Mathematics', title: 'Calculus: Differentiation & Integration', order: 1 },
    { key: 'Physical Science::Combined Mathematics', title: 'Quadratic Equations & Inequalities', order: 2 },
    { key: 'Physical Science::Chemistry', title: 'Atomic Structure & Chemical Bonding', order: 1 },
    { key: 'Physical Science::Chemistry', title: 'Chemical Equilibrium & pH', order: 2 },
    { key: 'Biological Science::Biology', title: 'Cell Structure & Metabolism', order: 1 },
    { key: 'Biological Science::Biology', title: 'Molecular Genetics & Inheritance', order: 2 },
    { key: 'Commerce::Accounting', title: 'Accounting Principles & Financial Statements', order: 1 },
    { key: 'Commerce::Economics', title: 'Demand, Supply & Market Equilibrium', order: 1 },
    { key: 'Technology::Information & Communication Technology', title: 'Logic Gates & Boolean Algebra', order: 1 },
  ];

  const lessonMap = {};
  for (const lDef of lessonDefs) {
    const subjectDoc = subjectMap[lDef.key];
    let lesson = await Lesson.findOne({ title: lDef.title, subject: subjectDoc._id });
    if (!lesson) {
      lesson = await Lesson.create({
        title: lDef.title,
        stream: subjectDoc.stream,
        subject: subjectDoc._id,
        order: lDef.order,
      });
    }
    lessonMap[`${lDef.key}::${lDef.title}`] = lesson;
  }

  // 5. Seed Sample Published MCQ Questions (with KaTeX formulas)
  const existingQuestionsCount = await Question.countDocuments();
  if (existingQuestionsCount === 0) {
    const sampleQuestions = [
      {
        lessonKey: 'Physical Science::Physics::Mechanics & Kinematics',
        questionText:
          'A projectile is launched from horizontal ground with an initial speed $u$ at an angle $\\theta$ above the horizontal. Neglecting air resistance, what is the maximum height $H$ reached by the projectile?',
        options: [
          '$H = \\frac{u^2 \\sin^2\\theta}{2g}$',
          '$H = \\frac{u^2 \\sin(2\\theta)}{g}$',
          '$H = \\frac{u^2 \\cos^2\\theta}{2g}$',
          '$H = \\frac{u \\sin\\theta}{g}$',
        ],
        correctAnswer: 0,
        explanation:
          'Using $v_y^2 = u_y^2 - 2gH$ at the highest point where $v_y = 0$ and $u_y = u\\sin\\theta$, we get $0 = u^2\\sin^2\\theta - 2gH$, hence $H = \\frac{u^2\\sin^2\\theta}{2g}$.',
        difficulty: 'Easy',
      },
      {
        lessonKey: 'Physical Science::Physics::Mechanics & Kinematics',
        questionText:
          'A particle of mass $2\\text{ kg}$ moves with velocity $\\vec{v} = (3\\hat{i} + 4\\hat{j})\\text{ m s}^{-1}$. What is its kinetic energy?',
        options: ['$10\\text{ J}$', '$25\\text{ J}$', '$50\\text{ J}$', '$12.5\\text{ J}$'],
        correctAnswer: 1,
        explanation:
          'Speed squared is $v^2 = 3^2 + 4^2 = 25\\text{ m}^2\\text{ s}^{-2}$. Kinetic energy $E_k = \\frac{1}{2}mv^2 = \\frac{1}{2}(2)(25) = 25\\text{ J}$.',
        difficulty: 'Easy',
      },
      {
        lessonKey: 'Physical Science::Physics::Current Electricity & Circuits',
        questionText:
          'Three resistors of resistance $6\\,\\Omega$ each are connected in parallel. What is the equivalent resistance of the combination?',
        options: ['$18\\,\\Omega$', '$3\\,\\Omega$', '$2\\,\\Omega$', '$1\\,\\Omega$'],
        correctAnswer: 2,
        explanation:
          'For parallel resistors, $\\frac{1}{R_{\\text{eq}}} = \\frac{1}{6} + \\frac{1}{6} + \\frac{1}{6} = \\frac{3}{6} = \\frac{1}{2}$, so $R_{\\text{eq}} = 2\\,\\Omega$.',
        difficulty: 'Easy',
      },
      {
        lessonKey: 'Physical Science::Physics::Current Electricity & Circuits',
        questionText:
          'A cell of electromotive force $E = 12\\text{ V}$ and internal resistance $r = 1\\,\\Omega$ is connected to an external resistor $R = 5\\,\\Omega$. What is the terminal potential difference across the cell?',
        options: ['$12\\text{ V}$', '$10\\text{ V}$', '$8\\text{ V}$', '$2\\text{ V}$'],
        correctAnswer: 1,
        explanation:
          'Current $I = \\frac{E}{R + r} = \\frac{12}{5 + 1} = 2\\text{ A}$. Terminal p.d. $V = IR = 2 \\times 5 = 10\\text{ V}$.',
        difficulty: 'Medium',
      },
      {
        lessonKey: 'Physical Science::Combined Mathematics::Calculus: Differentiation & Integration',
        questionText:
          'Evaluate the derivative $\\frac{d}{dx}\\left(x^3 e^{2x}\\right)$ with respect to $x$.',
        options: [
          '$3x^2 e^{2x}$',
          '$x^2 e^{2x}(3 + 2x)$',
          '$2x^3 e^{2x}$',
          '$x^2 e^{2x}(3 + x)$',
        ],
        correctAnswer: 1,
        explanation:
          'By the product rule: $\\frac{d}{dx}(x^3 e^{2x}) = 3x^2 e^{2x} + x^3(2e^{2x}) = x^2 e^{2x}(3 + 2x)$.',
        difficulty: 'Medium',
      },
      {
        lessonKey: 'Physical Science::Combined Mathematics::Calculus: Differentiation & Integration',
        questionText: 'What is the value of the definite integral $\\int_0^1 (3x^2 + 2x)\\,dx$?',
        options: ['$1$', '$2$', '$3$', '$5$'],
        correctAnswer: 1,
        explanation:
          '$\\int_0^1 (3x^2 + 2x)\\,dx = \\left[x^3 + x^2\\right]_0^1 = (1 + 1) - 0 = 2$.',
        difficulty: 'Easy',
      },
      {
        lessonKey: 'Physical Science::Chemistry::Atomic Structure & Chemical Bonding',
        questionText:
          'Which of the following species has a tetrahedral molecular geometry according to VSEPR theory?',
        options: ['$\\text{BF}_3$', '$\\text{NH}_3$', '$\\text{CH}_4$', '$\\text{SF}_4$'],
        correctAnswer: 2,
        explanation:
          '$\\text{CH}_4$ has 4 bonding electron pairs and 0 lone pairs around the central carbon atom, giving a tetrahedral geometry with bond angles of $109.5^\\circ$.',
        difficulty: 'Easy',
      },
      {
        lessonKey: 'Physical Science::Chemistry::Chemical Equilibrium & pH',
        questionText:
          'What is the $\\text{pH}$ of a $0.005\\text{ mol dm}^{-3}$ aqueous solution of $\\text{H}_2\\text{SO}_4$ assuming complete dissociation of both protons at $25^\\circ\\text{C}$?',
        options: ['$1.0$', '$2.0$', '$2.3$', '$3.0$'],
        correctAnswer: 1,
        explanation:
          'Complete dissociation gives $[\\text{H}^+] = 2 \\times 0.005 = 0.01 = 10^{-2}\\text{ mol dm}^{-3}$. Therefore, $\\text{pH} = -\\log_{10}(10^{-2}) = 2.0$.',
        difficulty: 'Medium',
      },
      {
        lessonKey: 'Biological Science::Biology::Cell Structure & Metabolism',
        questionText:
          'Which organelle is primarily responsible for oxidative phosphorylation and ATP synthesis in eukaryotic cells?',
        options: ['Golgi apparatus', 'Mitochondrion', 'Lysosome', 'Smooth endoplasmic reticulum'],
        correctAnswer: 1,
        explanation:
          'The inner mitochondrial membrane houses the electron transport chain and ATP synthase, driving oxidative phosphorylation.',
        difficulty: 'Easy',
      },
      {
        lessonKey: 'Biological Science::Biology::Molecular Genetics & Inheritance',
        questionText:
          'During DNA replication, which enzyme synthesizes the new DNA strand by adding nucleotides in the $5\' \\to 3\'$ direction?',
        options: ['DNA helicase', 'DNA polymerase III', 'RNA primase', 'DNA ligase'],
        correctAnswer: 1,
        explanation:
          'DNA polymerase III catalyzes the formation of phosphodiester bonds, extending the new DNA strand in the $5\' \\to 3\'$ direction.',
        difficulty: 'Easy',
      },
      {
        lessonKey: 'Commerce::Accounting::Accounting Principles & Financial Statements',
        questionText:
          'According to the accounting equation, if total assets are $\\text{Rs. } 850,000$ and total liabilities are $\\text{Rs. } 320,000$, what is the owner\'s equity?',
        options: [
          'Rs. 1,170,000',
          'Rs. 530,000',
          'Rs. 320,000',
          'Rs. 430,000',
        ],
        correctAnswer: 1,
        explanation:
          'Assets = Liabilities + Equity. Therefore, Equity = Rs. 850,000 - Rs. 320,000 = Rs. 530,000.',
        difficulty: 'Easy',
      },
      {
        lessonKey: 'Commerce::Economics::Demand, Supply & Market Equilibrium',
        questionText:
          'If the price elasticity of demand ($\\text{PED}$) for a good is $-0.4$, how is the demand classified?',
        options: [
          'Price elastic',
          'Price inelastic',
          'Unitary elastic',
          'Perfectly elastic',
        ],
        correctAnswer: 1,
        explanation:
          'Since $|\\text{PED}| = 0.4 < 1$, the percentage change in quantity demanded is smaller than the percentage change in price, so demand is price inelastic.',
        difficulty: 'Easy',
      },
      {
        lessonKey: 'Technology::Information & Communication Technology::Logic Gates & Boolean Algebra',
        questionText:
          'Which Boolean expression is equivalent to $\\overline{A + B}$ according to De Morgan\'s theorem?',
        options: [
          '$\\overline{A} + \\overline{B}$',
          '$\\overline{A} \\cdot \\overline{B}$',
          '$A \\cdot B$',
          '$A + \\overline{B}$',
        ],
        correctAnswer: 1,
        explanation:
          'De Morgan\'s first theorem states that the complement of a sum equals the product of the complements: $\\overline{A + B} = \\overline{A} \\cdot \\overline{B}$.',
        difficulty: 'Easy',
      },
    ];

    for (const q of sampleQuestions) {
      const lessonDoc = lessonMap[q.lessonKey];
      await Question.create({
        stream: lessonDoc.stream,
        subject: lessonDoc.subject,
        lesson: lessonDoc._id,
        questionText: q.questionText,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        difficulty: q.difficulty,
        status: 'published',
        createdBy: adminUser._id,
      });
    }
    console.log(`Seeded ${sampleQuestions.length} sample MCQ questions.`);
  }

  // 6. Seed a demo student account
  const demoStudentEmail = 'student@almcq.lk';
  const existingStudent = await User.findOne({ email: demoStudentEmail });
  if (!existingStudent) {
    const physStream = streamMap['Physical Science'];
    await User.create({
      fullName: 'Kasun Perera',
      email: demoStudentEmail,
      password: 'Student@2026!',
      role: 'student',
      stream: physStream._id,
      examYear: 2026,
      isActive: true,
    });
    console.log(`Created demo student account: ${demoStudentEmail}`);
  }

  console.log('Database seeding completed successfully.');
  await mongoose.connection.close();
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

import { PrismaClient, Role, TopicStatus, ThesisStage, ApplicationStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const pw = bcrypt.hashSync('secret123', 10);
  const supervisorMeta = [
    {
      email: 'prof1@uni.edu',
      name: 'Dra. Sofia Delgado',
      researchAreas: [
        'DevOps & Software Engineering Automation',
        'Operating Systems & Systems Software',
      ],
      courses: ['AUT501', 'OPS620'],
    },
    {
      email: 'prof2@uni.edu',
      name: 'Dr. Martin Herrera',
      researchAreas: ['Data Engineering Systems', 'Digital Systems & Architecture'],
      courses: ['DATA540', 'ARCH605'],
    },
    {
      email: 'prof3@uni.edu',
      name: 'Dra. Elena Paredes',
      researchAreas: ['Robotics & Embedded AI'],
      courses: ['ROB510', 'EMB602'],
    },
    {
      email: 'prof4@uni.edu',
      name: 'Dr. Javier Rojas',
      researchAreas: ['Operating Systems & Systems Software', 'Digital Systems & Architecture'],
      courses: ['SYS550', 'HW680'],
    },
    {
      email: 'prof5@uni.edu',
      name: 'Dra. Laura Medina',
      researchAreas: ['DevOps & Software Engineering Automation', 'Data Engineering Systems'],
      courses: ['DEV515', 'DATA630'],
    },
  ];

  const supervisors = await Promise.all(
    supervisorMeta.map((meta) =>
      prisma.user.upsert({
        where: { email: meta.email },
        update: { name: meta.name, role: Role.SUPERVISOR, passwordHash: pw },
        create: { email: meta.email, name: meta.name, role: Role.SUPERVISOR, passwordHash: pw },
      }),
    ),
  );

  const students = await Promise.all(
    ['stu1@uni.edu', 'stu2@uni.edu', 'stu3@uni.edu', 'stu4@uni.edu', 'stu5@uni.edu'].map((email, i) =>
      prisma.user.upsert({
        where: { email },
        update: { name: `Estudiante ${i + 1}`, role: Role.STUDENT, passwordHash: pw },
        create: { email, name: `Estudiante ${i + 1}`, role: Role.STUDENT, passwordHash: pw },
      }),
    ),
  );

  const admin = await prisma.user.upsert({
    where: { email: 'admin@uni.edu' },
    update: { name: 'Administrador', role: Role.ADMIN, passwordHash: pw },
    create: { email: 'admin@uni.edu', name: 'Administrador', role: Role.ADMIN, passwordHash: pw },
  });

  for (let i = 0; i < supervisors.length; i++) {
    const meta = supervisorMeta[i];
    await prisma.supervisorProfile.upsert({
      where: { userId: supervisors[i].id },
      update: { courses: meta.courses, researchAreas: meta.researchAreas },
      create: { userId: supervisors[i].id, courses: meta.courses, researchAreas: meta.researchAreas },
    });
  }

  for (let i = 0; i < students.length; i++) {
    const credits = 181 + i * 9;
    await prisma.studentProfile.upsert({
      where: { userId: students[i].id },
      update: { major: 'CS', credits },
      create: { userId: students[i].id, major: 'CS', credits },
    });
  }

  const topicsData = [
    {
      title: 'Optimización de pipelines MLOps',
      description: 'Automatización de despliegues y pruebas para modelos de IA',
      tags: ['MLOps', 'DevOps'],
    },
    {
      title: 'Ingesta de datos en tiempo real',
      description: 'Diseño de sistemas de streaming para IoT industrial',
      tags: ['Streaming', 'IoT'],
    },
    {
      title: 'Arquitecturas digitales sostenibles',
      description: 'Evaluación de consumo energético en hardware especializado',
      tags: ['Hardware', 'Sostenibilidad'],
    },
  ];

  const topicOwner = supervisors[0];
  for (const data of topicsData) {
    await prisma.topic.create({
      data: {
        title: data.title,
        description: data.description,
        tags: data.tags,
        status: TopicStatus.OPEN,
        createdById: topicOwner.id,
      },
    });
  }

  const sampleTopic = await prisma.topic.findFirst({ where: { status: TopicStatus.OPEN } });
  if (sampleTopic) {
    const approvedApp = await prisma.application.create({
      data: {
        topicId: sampleTopic.id,
        studentId: students[0].id,
        supervisorId: supervisors[0].id,
        researchArea: supervisorMeta[0].researchAreas[0],
        intro: 'Me interesa automatizar pruebas y despliegues en entornos complejos.',
        status: ApplicationStatus.APPROVED,
        decidedAt: new Date(),
        approvedAt: new Date(),
      },
    });

    await prisma.thesis.create({
      data: {
        studentId: approvedApp.studentId,
        supervisorId: approvedApp.supervisorId,
        topicId: sampleTopic.id,
        stage: ThesisStage.PROPOSAL,
        progress: 10,
      },
    });

    await prisma.chatThread.upsert({
      where: { studentId_supervisorId: { studentId: approvedApp.studentId, supervisorId: approvedApp.supervisorId } },
      update: {},
      create: { studentId: approvedApp.studentId, supervisorId: approvedApp.supervisorId },
    });
  }

  console.log('Seed completed:', {
    supervisors: supervisors.map((x) => x.email),
    students: students.map((x) => x.email),
    admin: admin.email,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

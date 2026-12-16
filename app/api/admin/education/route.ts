import { prisma } from '@/lib/prisma';
import { createCrudHandlers } from '@/lib/adminCrud';
import { educationSchema } from '@/lib/validation';

export const { POST, PUT, DELETE } = createCrudHandlers({
    label: 'education entry',
    schema: educationSchema,
    operations: {
        create: (data) => prisma.education.create({ data }),
        update: (id, data) => prisma.education.update({ where: { id }, data }),
        remove: (id) => prisma.education.delete({ where: { id } }),
    },
});

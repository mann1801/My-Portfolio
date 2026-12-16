import { prisma } from '@/lib/prisma';
import { createCrudHandlers } from '@/lib/adminCrud';
import { experienceSchema } from '@/lib/validation';

export const { POST, PUT, DELETE } = createCrudHandlers({
    label: 'experience entry',
    schema: experienceSchema,
    operations: {
        create: (data) => prisma.experience.create({ data }),
        update: (id, data) => prisma.experience.update({ where: { id }, data }),
        remove: (id) => prisma.experience.delete({ where: { id } }),
    },
});

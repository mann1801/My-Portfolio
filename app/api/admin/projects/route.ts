import { prisma } from '@/lib/prisma';
import { createCrudHandlers } from '@/lib/adminCrud';
import { projectSchema } from '@/lib/validation';

export const { POST, PUT, DELETE } = createCrudHandlers({
    label: 'project',
    schema: projectSchema,
    operations: {
        create: (data) => prisma.project.create({ data }),
        update: (id, data) => prisma.project.update({ where: { id }, data }),
        remove: (id) => prisma.project.delete({ where: { id } }),
    },
});

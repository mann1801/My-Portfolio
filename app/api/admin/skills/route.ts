import { prisma } from '@/lib/prisma';
import { createCrudHandlers } from '@/lib/adminCrud';
import { skillSchema } from '@/lib/validation';

export const { POST, PUT, DELETE } = createCrudHandlers({
    label: 'skill',
    schema: skillSchema,
    operations: {
        create: (data) => prisma.skill.create({ data }),
        update: (id, data) => prisma.skill.update({ where: { id }, data }),
        remove: (id) => prisma.skill.delete({ where: { id } }),
    },
});

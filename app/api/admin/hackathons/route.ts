import { prisma } from '@/lib/prisma';
import { createCrudHandlers } from '@/lib/adminCrud';
import { hackathonSchema } from '@/lib/validation';

export const { POST, PUT, DELETE } = createCrudHandlers({
    label: 'hackathon',
    schema: hackathonSchema,
    operations: {
        create: (data) => prisma.hackathon.create({ data }),
        update: (id, data) => prisma.hackathon.update({ where: { id }, data }),
        remove: (id) => prisma.hackathon.delete({ where: { id } }),
    },
});

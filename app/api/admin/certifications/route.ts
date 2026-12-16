import { prisma } from '@/lib/prisma';
import { createCrudHandlers } from '@/lib/adminCrud';
import { certificationSchema } from '@/lib/validation';

export const { POST, PUT, DELETE } = createCrudHandlers({
    label: 'certification',
    schema: certificationSchema,
    operations: {
        create: (data) => prisma.certification.create({ data }),
        update: (id, data) => prisma.certification.update({ where: { id }, data }),
        remove: (id) => prisma.certification.delete({ where: { id } }),
    },
});

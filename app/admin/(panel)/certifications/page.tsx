import CrudManager, { type FieldConfig } from '@/components/admin/CrudManager';

const fields: FieldConfig[] = [
    { name: 'name', label: 'Name', type: 'text', required: true, wide: true },
    { name: 'issuer', label: 'Issuer', type: 'text', required: true },
    { name: 'year', label: 'Year', type: 'number', required: true, min: 1990, max: 2100, defaultValue: new Date().getFullYear() },
];

export default function CertificationsAdmin() {
    return (
        <CrudManager
            title="Certifications" description="Manage your certifications." noun="certification"
            listUrl="/api/public/certifications" writeUrl="/api/admin/certifications" fields={fields}
            titleField="name" metaFields={['issuer', 'year']}
        />
    );
}

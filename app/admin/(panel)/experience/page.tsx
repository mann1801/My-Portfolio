import CrudManager, { type FieldConfig } from '@/components/admin/CrudManager';

const fields: FieldConfig[] = [
    { name: 'role', label: 'Role / position', type: 'text', required: true, placeholder: 'Full Stack Developer' },
    { name: 'company', label: 'Company', type: 'text', required: true, placeholder: 'Tech Company Inc.' },
    { name: 'duration', label: 'Duration', type: 'text', required: true, wide: true, placeholder: 'June 2024 - Present' },
    { name: 'description', label: 'Description', type: 'textarea', required: true, help: 'Each line is shown as a separate point.' },
];

export default function ExperienceAdmin() {
    return (
        <CrudManager
            title="Experience" description="Manage your work experience." noun="experience entry"
            listUrl="/api/public/experience" writeUrl="/api/admin/experience" fields={fields}
            titleField="role" metaFields={['company', 'duration']} bodyField="description"
        />
    );
}

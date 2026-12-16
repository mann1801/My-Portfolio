import CrudManager, { type FieldConfig } from '@/components/admin/CrudManager';

const fields: FieldConfig[] = [
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'role', label: 'Role', type: 'text', required: true },
    { name: 'description', label: 'Project / description', type: 'text', required: true },
    { name: 'year', label: 'Year', type: 'number', required: true, min: 1990, max: 2100, defaultValue: new Date().getFullYear() },
];

export default function HackathonsAdmin() {
    return (
        <CrudManager
            title="Hackathons" description="Manage hackathons and competitions." noun="hackathon"
            listUrl="/api/public/hackathons" writeUrl="/api/admin/hackathons" fields={fields}
            titleField="name" metaFields={['year', 'role']} bodyField="description"
        />
    );
}

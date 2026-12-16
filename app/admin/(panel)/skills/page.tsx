import CrudManager, { type FieldConfig } from '@/components/admin/CrudManager';

const fields: FieldConfig[] = [
    { name: 'category', label: 'Category', type: 'select', required: true, options: ['Programming', 'Frameworks', 'Tools', 'Databases', 'AI Tools', 'Networking'] },
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'proficiency', label: 'Proficiency', type: 'range', min: 1, max: 100, defaultValue: 50, wide: true, help: 'Sets the height of this skill\'s tower in the 3D skyline.' },
];

export default function SkillsAdmin() {
    return (
        <CrudManager
            title="Skills" description="Manage the skills shown in the skyline." noun="skill"
            listUrl="/api/public/skills" writeUrl="/api/admin/skills" fields={fields}
            titleField="name" metaFields={['category', 'proficiency']}
        />
    );
}

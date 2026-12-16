import CrudManager, { type FieldConfig } from '@/components/admin/CrudManager';

const fields: FieldConfig[] = [
    { name: 'degree', label: 'Degree', type: 'text', required: true, placeholder: 'B.Tech Computer Science' },
    { name: 'institution', label: 'Institution', type: 'text', required: true, placeholder: 'LJ University' },
    { name: 'period', label: 'Period', type: 'text', required: true, placeholder: 'August 2023 – August 2027' },
    { name: 'status', label: 'Status', type: 'text', required: true, placeholder: 'Current Status: Semester 6.' },
    { name: 'gpa', label: 'GPA / CGPA', type: 'number', required: true, min: 0, step: 0.01 },
    { name: 'maxGpa', label: 'Maximum GPA (e.g. 10 or 4.0)', type: 'number', required: true, min: 0, step: 0.01, defaultValue: 10 },
];

export default function EducationAdmin() {
    return (
        <CrudManager
            title="Education" description="Manage your education history." noun="education entry"
            listUrl="/api/public/education" writeUrl="/api/admin/education" fields={fields}
            titleField="degree" metaFields={['institution', 'period']} bodyField="status"
        />
    );
}

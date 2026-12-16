import CrudManager, { type FieldConfig } from '@/components/admin/CrudManager';

const fields: FieldConfig[] = [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'tech_stack', label: 'Tech stack (comma separated)', type: 'tags', required: true, placeholder: 'React, Node.js, PostgreSQL' },
    { name: 'description', label: 'Description', type: 'textarea', required: true, help: 'Start lines with "–" or "-" to show them as bullet points.' },
    { name: 'architecture_overview', label: 'Architecture flow', type: 'text', wide: true, placeholder: 'Frontend -> API -> Database', help: 'Separate steps with "->". Each step becomes a node in the 3D pipeline.' },
    { name: 'github_link', label: 'GitHub link', type: 'url', placeholder: 'https://github.com/…' },
    { name: 'live_link', label: 'Live link', type: 'url', placeholder: 'https://…' },
    { name: 'featured', label: 'Featured (shown on the public page)', type: 'checkbox', defaultValue: true },
];

export default function ProjectsAdmin() {
    return (
        <CrudManager
            title="Projects" description="Add, edit, or delete your portfolio projects." noun="project"
            listUrl="/api/public/projects" writeUrl="/api/admin/projects" fields={fields}
            titleField="title" bodyField="description" tagsField="tech_stack"
        />
    );
}

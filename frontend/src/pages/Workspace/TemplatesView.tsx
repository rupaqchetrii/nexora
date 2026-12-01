import { BookTemplate, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { workspaceService } from '../../services/workspaceService';
import type { NoteTemplate } from '../../types/workspace';

export function TemplatesView({ searchQuery = '' }: { searchQuery?: string }) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<NoteTemplate[]>([]);
  const [category, setCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    workspaceService
      .listTemplates(session?.access_token)
      .then((list) => {
        if (active) setTemplates(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session?.access_token]);

  const categories = ['All', ...Array.from(new Set(templates.map((t) => t.category)))];

  const filtered = templates.filter((t) => {
    const matchesCategory = category === 'All' || t.category === category;
    const matchesSearch = searchQuery.trim()
      ? t.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.trim().toLowerCase())
      : true;
    return matchesCategory && matchesSearch;
  });

  const personal = filtered.filter((t) => !t.is_system);
  const builtIn = filtered.filter((t) => t.is_system);

  const handleUseTemplate = async (tpl: NoteTemplate) => {
    try {
      const nb = await workspaceService.createNotebook(
        {
          title: tpl.name,
          description: tpl.description,
          editorMode: tpl.page_type,
        },
        session?.access_token,
      );
      await workspaceService.createPage(
        nb.id,
        {
          pageNumber: 1,
          pageType: tpl.page_type,
          content: tpl.content_json,
          settings: tpl.settings_json,
        },
        session?.access_token,
      );
      toast.success(`Created notebook from "${tpl.name}".`);
      navigate(`/workspace/notebook/${nb.id}`);
    } catch (err: any) {
      toast.error(err?.message ?? 'Could not create notebook from template.');
    }
  };

  const handleDeletePersonal = async (tpl: NoteTemplate) => {
    await workspaceService.deleteTemplate(tpl.id, session?.access_token);
    setTemplates((prev) => prev.filter((item) => item.id !== tpl.id));
    toast.success(`Removed template "${tpl.name}".`);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-text-primary">
            Template Gallery
          </h1>
          <p className="text-sm text-text-secondary">
            Start structured study notes, lab reports, or formula sheets in one click.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-control text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-accent text-white'
                  : 'border border-border bg-surface text-text-secondary hover:text-text-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-text-secondary">Loading templates...</div>
      ) : (
        <>
          {personal.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Personal Templates
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {personal.map((tpl) => (
                  <TemplateCard
                    key={tpl.id}
                    template={tpl}
                    onUse={() => handleUseTemplate(tpl)}
                    onDelete={() => handleDeletePersonal(tpl)}
                  />
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Academic Templates
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {builtIn.map((tpl) => (
                <TemplateCard
                  key={tpl.id}
                  template={tpl}
                  onUse={() => handleUseTemplate(tpl)}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function TemplateCard({
  template,
  onUse,
  onDelete,
}: {
  template: NoteTemplate;
  onUse: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className="rounded-panel border border-border bg-surface p-4 flex flex-col justify-between gap-4 hover:border-accent/50 transition-colors">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookTemplate className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
            <h3 className="font-heading text-sm font-semibold text-text-primary">
              {template.name}
            </h3>
          </div>
          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-control bg-bg text-text-secondary">
            {template.category}
          </span>
        </div>
        <p className="text-xs text-text-secondary line-clamp-2">{template.description}</p>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-border/70">
        <Button size="sm" onClick={onUse}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Use template
        </Button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete template ${template.name}`}
            className="p-1.5 rounded-control text-text-secondary hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

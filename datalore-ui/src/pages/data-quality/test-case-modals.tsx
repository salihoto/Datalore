import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { searchEntities } from '@/lib/api/search';
import { patchEntity, replaceOp } from '@/lib/api/patch';

import {
  addTestCasesToBundle,
  createBundleSuite,
  createTestCase,
  deleteTestCaseById,
  listTestDefinitions,
  listTestSuitesBySearch,
  TestCase,
  TestDefinition,
  TestSuite,
} from './api';

const TEST_CASE_ENTITY = 'dataQuality/testCases';

export function EditTestCaseDialog({
  testCase,
  onClose,
  onSaved,
}: {
  testCase: TestCase | null;
  onClose: () => void;
  onSaved: (tc: TestCase) => void;
}) {
  const [displayName, setDisplayName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(testCase?.displayName ?? '');
    setDescription(testCase?.description ?? '');
  }, [testCase]);

  const save = async () => {
    if (!testCase) return;
    setSaving(true);
    try {
      const updated = await patchEntity<TestCase>(TEST_CASE_ENTITY, testCase.id, [
        replaceOp('/displayName', displayName || undefined),
        replaceOp('/description', description || ''),
      ]);
      onSaved(updated);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog onOpenChange={(o) => !o && onClose()} open={Boolean(testCase)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle data-testid="edit-test-case-drawer-title">Edit Test Case</DialogTitle>
          <DialogDescription>{testCase?.name}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Display Name</span>
            <Input onChange={(e) => setDisplayName(e.target.value)} value={displayName} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Description</span>
            <textarea
              className="border-input min-h-24 rounded-md border px-3 py-2 text-sm"
              onChange={(e) => setDescription(e.target.value)}
              value={description}
            />
          </label>
        </div>
        <DialogFooter>
          <Button data-testid="cancel-btn" onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button data-testid="update-btn" disabled={saving} onClick={save}>
            {saving ? 'Saving…' : 'Update'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteTestCaseDialog({
  testCase,
  onClose,
  onDeleted,
}: {
  testCase: TestCase | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const confirm = async () => {
    if (!testCase) return;
    setDeleting(true);
    try {
      await deleteTestCaseById(testCase.id);
      onDeleted();
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog onOpenChange={(o) => !o && onClose()} open={Boolean(testCase)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Test Case</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete{' '}
            <span className="text-foreground font-medium">{testCase?.name}</span>? This action
            cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button
            className="bg-destructive hover:bg-destructive/90 text-white"
            data-testid="confirm-delete"
            disabled={deleting}
            onClick={confirm}>
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AddToBundleDialog({
  open,
  testCaseIds,
  onClose,
  onAdded,
}: {
  open: boolean;
  testCaseIds: string[];
  onClose: () => void;
  onAdded: () => void;
}) {
  const [suites, setSuites] = useState<TestSuite[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    listTestSuitesBySearch({ testSuiteType: 'logical', includeEmptyTestSuites: true, limit: 50 })
      .then((r) => !cancelled && setSuites(r.data))
      .catch(() => !cancelled && setSuites([]));

    return () => {
      cancelled = true;
    };
  }, [open]);

  const add = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await addTestCasesToBundle(selected, testCaseIds);
      onAdded();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog onOpenChange={(o) => !o && onClose()} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add to Existing Bundle Suite</DialogTitle>
          <DialogDescription>
            Add {testCaseIds.length} selected test case(s) to a bundle suite.
          </DialogDescription>
        </DialogHeader>
        <select
          className="border-input rounded-md border px-3 py-2 text-sm"
          data-testid="bundle-suite-select"
          onChange={(e) => setSelected(e.target.value)}
          value={selected}>
          <option value="">Select a bundle suite…</option>
          {suites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.displayName || s.name}
            </option>
          ))}
        </select>
        <DialogFooter>
          <Button data-testid="cancel-button" onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button data-testid="add-button" disabled={!selected || saving} onClick={add}>
            {saving ? 'Adding…' : 'Add'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AsyncCombo<T>({
  placeholder,
  testId,
  selectedLabel,
  load,
  getKey,
  getLabel,
  getSub,
  onSelect,
}: {
  placeholder: string;
  testId: string;
  selectedLabel?: string;
  load: (search: string) => Promise<T[]>;
  getKey: (item: T) => string;
  getLabel: (item: T) => string;
  getSub?: (item: T) => string | undefined;
  onSelect: (item: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<T[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      load(search.trim())
        .then((r) => !cancelled && setItems(r))
        .catch(() => !cancelled && setItems([]));
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [open, search, load]);

  return (
    <div className="relative">
      <Input
        data-testid={testId}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          setSearch(e.target.value);
          setOpen(true);
        }}
        onClick={() => setOpen(true)}
        placeholder={placeholder}
        value={open ? search : selectedLabel ?? ''}
      />
      {open ? (
        <div className="bg-popover absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-md border shadow-md">
          {items.length === 0 ? (
            <div className="text-muted-foreground p-3 text-center text-xs">No results.</div>
          ) : (
            items.map((item) => (
              <button
                className="hover:bg-accent flex w-full flex-col items-start px-3 py-1.5 text-left"
                key={getKey(item)}
                onClick={() => {
                  onSelect(item);
                  setOpen(false);
                  setSearch('');
                }}
                type="button">
                <span className="text-sm">{getLabel(item)}</span>
                {getSub?.(item) ? (
                  <span className="text-muted-foreground text-[11px]">{getSub(item)}</span>
                ) : null}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}

export function CreateTestCaseDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (tc: TestCase) => void;
}) {
  const [name, setName] = useState('');
  const [tableFqn, setTableFqn] = useState('');
  const [definition, setDefinition] = useState<TestDefinition | null>(null);
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setTableFqn('');
      setDefinition(null);
      setParamValues({});
      setError(null);
    }
  }, [open]);

  const create = async () => {
    if (!name.trim() || !tableFqn || !definition) return;
    setSaving(true);
    setError(null);
    try {
      const tc = await createTestCase({
        name: name.trim(),
        entityLink: `<#E::table::${tableFqn}>`,
        testDefinition: definition.name,
        parameterValues: Object.entries(paramValues)
          .filter(([, v]) => v !== '')
          .map(([k, v]) => ({ name: k, value: v })),
      });
      onCreated(tc);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create test case');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog onOpenChange={(o) => !o && onClose()} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Test Case</DialogTitle>
          <DialogDescription>
            Create a table-level test on a data asset.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Table</span>
            <AsyncCombo
              getKey={(h) => h._id}
              getLabel={(h) => h._source.displayName || h._source.name || h._id}
              getSub={(h) => h._source.fullyQualifiedName}
              load={(s) =>
                searchEntities({ index: 'table', query: s, size: 25 }).then((r) => r.hits.hits)
              }
              onSelect={(h) => setTableFqn(h._source.fullyQualifiedName ?? '')}
              placeholder="Search table…"
              selectedLabel={tableFqn}
              testId="create-tc-table"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Test Type</span>
            <AsyncCombo
              getKey={(d) => d.id}
              getLabel={(d) => d.displayName || d.name}
              getSub={(d) => d.description?.slice(0, 60)}
              load={(s) => listTestDefinitions(s)}
              onSelect={(d) => {
                setDefinition(d);
                setParamValues({});
              }}
              placeholder="Search test type…"
              selectedLabel={definition?.displayName || definition?.name}
              testId="create-tc-definition"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Name</span>
            <Input
              data-testid="create-tc-name"
              onChange={(e) => setName(e.target.value)}
              placeholder="my_test_case"
              value={name}
            />
          </label>
          {definition?.parameterDefinition?.length ? (
            <div className="flex flex-col gap-2 rounded-md border p-3">
              <span className="text-muted-foreground text-xs font-medium">Parameters</span>
              {definition.parameterDefinition.map((param) => (
                <label className="flex flex-col gap-1 text-sm" key={param.name}>
                  <span>
                    {param.displayName || param.name}
                    {param.required ? <span className="text-destructive"> *</span> : null}
                  </span>
                  <Input
                    onChange={(e) =>
                      setParamValues((prev) => ({ ...prev, [param.name]: e.target.value }))
                    }
                    type={param.dataType === 'INT' || param.dataType === 'FLOAT' ? 'number' : 'text'}
                    value={paramValues[param.name] ?? ''}
                  />
                </label>
              ))}
            </div>
          ) : null}
          {error ? <p className="text-destructive text-xs">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button
            data-testid="create-tc-submit"
            disabled={!name.trim() || !tableFqn || !definition || saving}
            onClick={create}>
            {saving ? 'Creating…' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CreateBundleDialog({
  open,
  testCaseIds,
  onClose,
  onCreated,
}: {
  open: boolean;
  testCaseIds: string[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
    }
  }, [open]);

  const create = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const suite = await createBundleSuite(name.trim(), description);
      if (testCaseIds.length && suite.id) {
        await addTestCasesToBundle(suite.id, testCaseIds);
      }
      onCreated();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog onOpenChange={(o) => !o && onClose()} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Bundle Suite</DialogTitle>
          <DialogDescription>
            Create a bundle suite with {testCaseIds.length} selected test case(s).
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Name</span>
            <Input
              data-testid="test-suite-name"
              onChange={(e) => setName(e.target.value)}
              value={name}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Description</span>
            <textarea
              className="border-input min-h-20 rounded-md border px-3 py-2 text-sm"
              data-testid="test-suite-description"
              onChange={(e) => setDescription(e.target.value)}
              value={description}
            />
          </label>
        </div>
        <DialogFooter>
          <Button data-testid="cancel-button" onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button data-testid="submit-button" disabled={!name.trim() || saving} onClick={create}>
            {saving ? 'Creating…' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

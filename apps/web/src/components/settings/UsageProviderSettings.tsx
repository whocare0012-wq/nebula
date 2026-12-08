import { uiText } from "~/i18n";
import { Switch } from "../ui/switch";

import type { EnvironmentId, UnifiedSettings, UsageLimitSourceConfig } from "@t3tools/contracts";
import { T, useGT, Var } from "gt-react";
import { PlusIcon } from "lucide-react";
import { useId, useState } from "react";

import { useUpdateEnvironmentSettings } from "../../hooks/useSettings";
import { useServerConfigs } from "../../state/entities";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { AddUsageLimitSourceDialog } from "./AddUsageLimitSourceDialog";
import { parseAccountIds } from "./AddUsageLimitSourceDialog.logic";
import { useSearchableSetting } from "./settingsSearch";
import { SettingsRow, SettingsSection } from "./settingsLayout";

const CLI_PROXY_NAME = "CLI Proxy";

export function UsageProviderSettings({
  environmentId,
  environmentLabel,
  sources,
  cursorKeychainUsageEnabled,
  readOnly,
}: {
  readonly environmentId: EnvironmentId;
  readonly environmentLabel: string;
  readonly sources: UnifiedSettings["usageLimitSources"];
  readonly readOnly: boolean;
  readonly cursorKeychainUsageEnabled: boolean;
}) {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const updateSettings = useUpdateEnvironmentSettings(environmentId);
  const [adding, setAdding] = useState<"cliproxy" | "http" | null>(null);
  // Only macOS servers read this setting; elsewhere Cursor usage comes from its auth file.
  const keychainSetting =
    useServerConfigs().get(environmentId)?.environment.platform.os === "darwin";
  const entries = Object.entries(sources);

  return (
    <>
      <SettingsSection
        {...searchableSetting("usage-providers")}
        headerAction={
          !readOnly ? (
            <div className="flex gap-2">
              <Button size="xs" variant="outline" onClick={() => setAdding("cliproxy")}>
                <PlusIcon className="size-3" aria-hidden />
                <T>Add hub</T>
              </Button>
              <Button size="xs" variant="outline" onClick={() => setAdding("http")}>
                <PlusIcon className="size-3" aria-hidden />
                <T>Add HTTP source</T>
              </Button>
            </div>
          ) : null
        }
      >
        {keychainSetting ? (
          <SettingsRow
            title={uiText("Read Cursor account usage")}
            description={uiText(
              "Uses your existing Cursor CLI sign-in from the macOS Keychain to show usage and monthly limits. macOS may ask for permission.",
            )}
            control={
              <Switch
                checked={cursorKeychainUsageEnabled}
                disabled={readOnly}
                onCheckedChange={(enabled) =>
                  updateSettings({ cursorKeychainUsageEnabled: enabled })
                }
                aria-label={uiText("Read Cursor account usage")}
              />
            }
          />
        ) : null}
        {entries.length === 0 ? (
          <SettingsRow title={gt("No usage sources configured.")} />
        ) : (
          entries.map(([id, source]) => {
            const kindLabel =
              source.kind === "http"
                ? gt("HTTP quota source")
                : source.kind === "sub2api"
                  ? "Sub2API"
                  : CLI_PROXY_NAME;
            const label = source.label?.trim() || source.url;
            return (
              <SettingsRow
                key={id}
                title={label}
                description={
                  <span className="break-all">
                    {source.enabled ? kindLabel : gt("{name} · Disabled", { name: kindLabel })}
                    {label !== source.url ? ` · ${source.url}` : ""}
                    {source.accountIds?.length
                      ? ` · ${uiText("Account IDs")} ${source.accountIds.join(", ")}`
                      : ""}
                  </span>
                }
                control={
                  !readOnly ? (
                    <div className="flex gap-1">
                      {source.kind === "sub2api" ? (
                        <EditAccountIdsButton
                          source={source}
                          onSave={(accountIds) => {
                            const { accountIds: _previous, ...rest } = source;
                            updateSettings({
                              usageLimitSources: {
                                [id]: accountIds.length > 0 ? { ...rest, accountIds } : rest,
                              },
                            });
                          }}
                        />
                      ) : null}
                      <RemoveUsageProviderButton
                        label={label}
                        onConfirm={() => updateSettings({ usageLimitSources: { [id]: null } })}
                      />
                    </div>
                  ) : null
                }
              />
            );
          })
        )}
      </SettingsSection>
      {adding && !readOnly ? (
        <AddUsageLimitSourceDialog
          open
          kind={adding}
          onOpenChange={(open) => {
            if (!open) setAdding(null);
          }}
          environmentId={environmentId}
          environmentLabel={environmentLabel}
          sources={sources}
        />
      ) : null}
    </>
  );
}

/** The saved key travels back as its redaction marker, so the server keeps the stored secret. */
function EditAccountIdsButton({
  source,
  onSave,
}: {
  readonly source: UsageLimitSourceConfig;
  readonly onSave: (accountIds: ReadonlyArray<number>) => void;
}) {
  const formId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const accountIds = draft === null ? null : parseAccountIds(draft);
  return (
    <>
      <Button
        size="xs"
        variant="ghost"
        onClick={() => setDraft(source.accountIds?.join(", ") ?? "")}
      >
        {uiText("Account IDs")}
      </Button>
      <Dialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) setDraft(null);
        }}
      >
        <DialogPopup className="max-w-md">
          <DialogHeader>
            <DialogTitle>{uiText("Account IDs")}</DialogTitle>
          </DialogHeader>
          <DialogPanel>
            <form
              id={formId}
              className="grid gap-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                if (!accountIds) return;
                onSave(accountIds);
                setDraft(null);
              }}
            >
              <Input
                aria-label={uiText("Account IDs")}
                placeholder="1, 2"
                value={draft ?? ""}
                aria-invalid={accountIds === null || undefined}
                onChange={(event) => setDraft(event.target.value)}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                {uiText(
                  "For an admin key that can read account usage but not list accounts. Leave empty to read every Claude account.",
                )}
              </p>
            </form>
          </DialogPanel>
          <DialogFooter variant="bare">
            <Button variant="outline" onClick={() => setDraft(null)}>
              <T>Cancel</T>
            </Button>
            <Button type="submit" form={formId} disabled={!accountIds}>
              <T>Save</T>
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </>
  );
}

function RemoveUsageProviderButton({
  label,
  onConfirm,
}: {
  readonly label: string;
  readonly onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="xs" variant="ghost" onClick={() => setOpen(true)}>
        <T>Remove</T>
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              <T>
                Remove <Var>{label}</Var>?
              </T>
            </AlertDialogTitle>
            <AlertDialogDescription>
              <T>The saved connection and its credentials are removed from this environment.</T>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              <T>Cancel</T>
            </AlertDialogClose>
            <Button
              variant={"destructive"}
              onClick={() => {
                setOpen(false);
                onConfirm();
              }}
            >
              <T>Remove</T>
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </>
  );
}

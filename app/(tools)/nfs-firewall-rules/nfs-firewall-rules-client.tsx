"use client";

import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextField } from "@/components/ui/text-field";
import {
  type AddressFamily,
  buildNfsFirewallPlan,
  type FirewallFamily,
  type NfsFirewallResult,
  type NfsListenerRow,
  type NfsTransport,
  type NfsVersion,
  type ProtectedHost,
} from "@/lib/nfs-firewall/plan";

const SAMPLE_CIDR = "10.0.20.0/24";

function buildNfsConfSnippet(input: {
  mountdPort: string;
  statdPort: string;
  lockdTcpPort: string;
  lockdUdpPort: string;
  includeRquotad: boolean;
  rquotadPort: string;
}): string {
  const lines = [
    "# /etc/nfs.conf — pin static RPC ports for NFSv3 firewall rules",
    "[mountd]",
    `port = ${input.mountdPort.trim() || "20048"}`,
    "",
    "[statd]",
    `port = ${input.statdPort.trim() || "32765"}`,
    "",
    "[lockd]",
    `port = ${input.lockdTcpPort.trim() || "32768"}`,
    `udp-port = ${input.lockdUdpPort.trim() || "32768"}`,
  ];
  if (input.includeRquotad && input.rquotadPort.trim()) {
    lines.push("", `# Pin rpc.rquotad port to ${input.rquotadPort.trim()} in /etc/default/quota`);
  }
  lines.push("", "# Then restart: sudo systemctl restart nfs-server");
  return lines.join("\n");
}

export function NfsFirewallRulesClient() {
  const [nfsVersion, setNfsVersion] = useState<NfsVersion>("v4_1_plus");
  const [peerCidr, setPeerCidr] = useState("");
  const [firewallFamily, setFirewallFamily] = useState<FirewallFamily>("ufw");
  const [firewalldZone, setFirewalldZone] = useState("internal");
  const [protectedHost, setProtectedHost] = useState<ProtectedHost>("server");
  const [addressFamily, setAddressFamily] = useState<AddressFamily>("ipv4");
  const [transport, setTransport] = useState<NfsTransport>("tcp");

  const [mountdPort, setMountdPort] = useState("20048");
  const [statdPort, setStatdPort] = useState("32765");
  const [lockdTcpPort, setLockdTcpPort] = useState("32768");
  const [lockdUdpPort, setLockdUdpPort] = useState("32768");
  const [includeRquotad, setIncludeRquotad] = useState(false);
  const [rquotadPort, setRquotadPort] = useState("875");
  const [v4CallbackPort, setV4CallbackPort] = useState("32769");

  const [shown, setShown] = useState<{
    result: NfsFirewallResult;
    nfsVersion: NfsVersion;
    protectedHost: ProtectedHost;
    firewallFamily: FirewallFamily;
    nfsConf: string;
  } | null>(null);
  const [stale, setStale] = useState(false);

  function compute(overrides?: {
    peerCidr?: string;
    nfsVersion?: NfsVersion;
    addressFamily?: AddressFamily;
  }) {
    const nextCidr = overrides?.peerCidr ?? peerCidr;
    const nextVer = overrides?.nfsVersion ?? nfsVersion;
    const nextFamily = overrides?.addressFamily ?? addressFamily;
    const result = buildNfsFirewallPlan({
      nfsVersion: nextVer,
      protectedHost,
      firewallFamily,
      addressFamily: nextFamily,
      peerCidr: nextCidr,
      transport,
      firewalldZone,
      mountdPort,
      statdPort,
      lockdTcpPort,
      lockdUdpPort,
      includeRquotad,
      rquotadPort,
      v4CallbackPort,
    });
    setShown({
      result,
      nfsVersion: nextVer,
      protectedHost,
      firewallFamily,
      nfsConf: buildNfsConfSnippet({
        mountdPort,
        statdPort,
        lockdTcpPort,
        lockdUdpPort,
        includeRquotad,
        rquotadPort,
      }),
    });
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    compute();
  }

  function loadSample(version: NfsVersion = nfsVersion) {
    setNfsVersion(version);
    setAddressFamily("ipv4");
    setPeerCidr(SAMPLE_CIDR);
    compute({ peerCidr: SAMPLE_CIDR, nfsVersion: version, addressFamily: "ipv4" });
  }

  function reset() {
    setPeerCidr("");
    setShown(null);
    setStale(false);
  }

  const errors = shown?.result.status === "invalid" ? shown.result.errors : {};
  const showV3Ports = nfsVersion === "v3";
  const showV4Callback = nfsVersion === "v4_0" && protectedHost === "client";

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[17.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <ChoiceGroup
          choices={[
            { value: "v4_1_plus", label: "NFSv4" },
            { value: "v4_0", label: "v4.0" },
            { value: "v3", label: "NFSv3" },
          ]}
          label="NFS version"
          look="segmented"
          onChange={(value) => {
            if (value === "v4_1_plus" || value === "v4_0" || value === "v3") {
              setNfsVersion(value);
              if (shown) setStale(true);
            }
          }}
          value={nfsVersion}
        />

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.8125rem] font-medium text-fg">
              {protectedHost === "server" ? "Allowed client CIDR" : "Allowed server CIDR"}
            </span>
            <button
              className="cursor-pointer text-xs text-muted underline decoration-line-strong underline-offset-2 hover:text-fg"
              onClick={() => loadSample()}
              type="button"
            >
              Use {SAMPLE_CIDR}
            </button>
          </div>
          <TextField
            autoComplete="off"
            error={errors.peerCidr}
            hideLabel
            label="Allowed peer CIDR"
            onChange={(event) => {
              setPeerCidr(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder={addressFamily === "ipv4" ? "10.0.20.0/24" : "fd00:10::/64"}
            spellCheck={false}
            value={peerCidr}
          />
        </div>

        <ChoiceGroup
          choices={[
            { value: "ufw", label: "UFW" },
            { value: "nftables", label: "nft" },
            { value: "firewalld", label: "fwd" },
          ]}
          label="Firewall"
          look="segmented"
          onChange={(value) => {
            if (value === "ufw" || value === "nftables" || value === "firewalld") {
              setFirewallFamily(value);
              if (shown) setStale(true);
            }
          }}
          value={firewallFamily}
        />

        {firewallFamily === "firewalld" ? (
          <TextField
            autoComplete="off"
            error={errors.firewalldZone}
            label="firewalld zone"
            onChange={(event) => {
              setFirewalldZone(event.target.value);
              if (shown) setStale(true);
            }}
            placeholder="internal"
            spellCheck={false}
            value={firewalldZone}
          />
        ) : null}

        <Disclosure defaultOpen={showV3Ports || showV4Callback} title="Pin v3 ports & host options">
          <div className="flex flex-col gap-3">
            <ChoiceGroup
              choices={[
                { value: "server", label: "NFS Server" },
                { value: "client", label: "NFS Client" },
              ]}
              label="Protected host"
              look="segmented"
              onChange={(value) => {
                if (value === "server" || value === "client") {
                  setProtectedHost(value);
                  if (shown) setStale(true);
                }
              }}
              value={protectedHost}
            />

            <ChoiceGroup
              choices={[
                { value: "ipv4", label: "IPv4" },
                { value: "ipv6", label: "IPv6" },
              ]}
              label="IP family"
              look="segmented"
              onChange={(value) => {
                if (value === "ipv4" || value === "ipv6") {
                  setAddressFamily(value);
                  if (shown) setStale(true);
                }
              }}
              value={addressFamily}
            />

            {showV3Ports ? (
              <>
                <ChoiceGroup
                  choices={[
                    { value: "tcp", label: "TCP" },
                    { value: "tcp_udp", label: "TCP + UDP" },
                  ]}
                  label="v3 Transport"
                  look="segmented"
                  onChange={(value) => {
                    if (value === "tcp" || value === "tcp_udp") {
                      setTransport(value);
                      if (shown) setStale(true);
                    }
                  }}
                  value={transport}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  {protectedHost === "server" ? (
                    <NumberField
                      error={errors.mountdPort}
                      label="mountd"
                      onChange={(event) => {
                        setMountdPort(event.target.value);
                        if (shown) setStale(true);
                      }}
                      value={mountdPort}
                    />
                  ) : null}
                  <NumberField
                    error={errors.statdPort}
                    label="statd"
                    onChange={(event) => {
                      setStatdPort(event.target.value);
                      if (shown) setStale(true);
                    }}
                    value={statdPort}
                  />
                  <NumberField
                    error={errors.lockdTcpPort}
                    label="lockd TCP"
                    onChange={(event) => {
                      setLockdTcpPort(event.target.value);
                      if (shown) setStale(true);
                    }}
                    value={lockdTcpPort}
                  />
                  {transport === "tcp_udp" ? (
                    <NumberField
                      error={errors.lockdUdpPort}
                      label="lockd UDP"
                      onChange={(event) => {
                        setLockdUdpPort(event.target.value);
                        if (shown) setStale(true);
                      }}
                      value={lockdUdpPort}
                    />
                  ) : null}
                </div>
                {protectedHost === "server" ? (
                  <>
                    <Switch
                      checked={includeRquotad}
                      label="Include rpc.rquotad"
                      onChange={(event) => {
                        setIncludeRquotad(event.target.checked);
                        if (shown) setStale(true);
                      }}
                    />
                    {includeRquotad ? (
                      <NumberField
                        error={errors.rquotadPort}
                        label="rquotad port"
                        onChange={(event) => {
                          setRquotadPort(event.target.value);
                          if (shown) setStale(true);
                        }}
                        value={rquotadPort}
                      />
                    ) : null}
                  </>
                ) : null}
              </>
            ) : null}

            {showV4Callback ? (
              <NumberField
                error={errors.v4CallbackPort}
                label="v4.0 callback TCP port"
                onChange={(event) => {
                  setV4CallbackPort(event.target.value);
                  if (shown) setStale(true);
                }}
                value={v4CallbackPort}
              />
            ) : null}
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Generate rules
          </Button>
          {peerCidr.trim() !== "" || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="NFS firewall plan" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Options changed. Click Generate rules to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={() => loadSample("v4_1_plus")} size="sm" variant="secondary">
                  Try NFSv4 · 10.0.20.0/24
                </Button>
              }
              description="Generates scoped UFW, nftables, or firewalld rules for NFSv4 (TCP 2049 only) or NFSv3 with static /etc/nfs.conf port pinning."
              title="Enter your allowed CIDR subnet to generate rules"
            />
          </div>
        ) : shown.result.status === "invalid" ? (
          <StatusMessage tone="danger">
            {Object.values(shown.result.errors).filter(Boolean).join(" ")}
          </StatusMessage>
        ) : shown.result.status === "no_additional_rule" ? (
          <div className={cx("flex flex-col gap-4 transition-opacity", stale && "opacity-60")}>
            <StatusMessage tone="success">{shown.result.answer}</StatusMessage>
            {shown.result.warnings.length > 0 ? (
              <StatusMessage tone="warning">{shown.result.warnings.join(" ")}</StatusMessage>
            ) : null}
            <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-sm text-muted">
              {shown.result.verification.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        ) : shown.result.status === "incomplete" ? (
          <div className={cx("flex flex-col gap-4 transition-opacity", stale && "opacity-60")}>
            <StatusMessage tone="warning">{shown.result.answer}</StatusMessage>
            {shown.result.rows.length > 0 ? (
              <DataTable
                columns={[
                  {
                    key: "service",
                    label: "Service",
                    render: (row: NfsListenerRow) => (
                      <span className="font-mono text-xs font-medium">{row.service}</span>
                    ),
                  },
                  {
                    key: "port",
                    label: "Port",
                    type: "number",
                    render: (row: NfsListenerRow) => (
                      <span className="tabular font-mono text-xs text-accent-text">{row.port}</span>
                    ),
                  },
                  {
                    key: "protocol",
                    label: "Proto",
                    render: (row: NfsListenerRow) => (
                      <span className="font-mono text-xs uppercase text-muted">{row.protocol}</span>
                    ),
                  },
                  {
                    key: "peerCidr",
                    label: "Source",
                    render: (row: NfsListenerRow) => (
                      <span className="font-mono text-xs text-fg">{row.peerCidr}</span>
                    ),
                  },
                ]}
                label="Known fixed NFS ports"
                rowKey={(row: NfsListenerRow) => `${row.service}-${row.protocol}-${row.port}`}
                rows={[...shown.result.rows]}
              />
            ) : null}
          </div>
        ) : (
          <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusDot tone="success">{shown.result.answer}</StatusDot>
              {shown.result.copyText ? (
                <ActionButton
                  kind="copy"
                  label="Copy full plan"
                  size="sm"
                  text={shown.result.copyText}
                  variant="ghost"
                />
              ) : null}
            </div>

            {shown.result.warnings.length > 0 ? (
              <StatusMessage tone="warning">{shown.result.warnings.join(" ")}</StatusMessage>
            ) : null}

            <DataTable
              columns={[
                {
                  key: "service",
                  label: "Service",
                  render: (row: NfsListenerRow) => (
                    <span className="font-mono text-xs font-medium text-fg">{row.service}</span>
                  ),
                },
                {
                  key: "port",
                  label: "Port",
                  type: "number",
                  render: (row: NfsListenerRow) => (
                    <span className="tabular font-mono text-xs font-semibold text-accent-text">
                      {row.port}
                    </span>
                  ),
                },
                {
                  key: "protocol",
                  label: "Proto",
                  render: (row: NfsListenerRow) => (
                    <span className="font-mono text-xs uppercase text-muted">{row.protocol}</span>
                  ),
                },
                {
                  key: "peerCidr",
                  label: "Source",
                  render: (row: NfsListenerRow) => (
                    <span className="font-mono text-xs text-fg">{row.peerCidr}</span>
                  ),
                },
              ]}
              label="Required NFS firewall ports"
              rowKey={(row: NfsListenerRow) => `${row.service}-${row.protocol}-${row.port}`}
              rows={[...shown.result.rows]}
            />

            {shown.result.translation.status === "ready" ? (
              shown.nfsVersion === "v3" && shown.protectedHost === "server" ? (
                <Tabs
                  items={[
                    {
                      id: "firewall",
                      label: `${shown.result.translation.label} (${shown.result.rows.length} ports)`,
                      content: (
                        <CodeBlock
                          code={shown.result.translation.commands.join("\n")}
                          highlight={() => true}
                          language={shown.firewallFamily === "nftables" ? "nft" : "bash"}
                          title={shown.result.translation.label}
                        />
                      ),
                    },
                    {
                      id: "nfs-conf",
                      label: "/etc/nfs.conf",
                      content: (
                        <CodeBlock
                          code={shown.nfsConf}
                          language="ini"
                          title="/etc/nfs.conf (pin static v3 ports)"
                        />
                      ),
                    },
                  ]}
                  label="Firewall commands and NFS config"
                />
              ) : (
                <CodeBlock
                  code={shown.result.translation.commands.join("\n")}
                  highlight={() => true}
                  language={shown.firewallFamily === "nftables" ? "nft" : "bash"}
                  title={`${shown.result.translation.label} (${shown.result.rows.length} port${shown.result.rows.length === 1 ? "" : "s"})`}
                />
              )
            ) : (
              <StatusMessage tone="warning">{shown.result.translation.note}</StatusMessage>
            )}

            {shown.result.verification.length > 0 ? (
              <Disclosure title="Verification commands">
                <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-sm text-muted">
                  {shown.result.verification.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </Disclosure>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}

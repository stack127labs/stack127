import { adNetworkCheckerArt } from "@/art/ad-network-checker";
import { adNetworkRequirementsCheckerArt } from "@/art/ad-network-requirements-checker";
import { adRevenueCalculatorArt } from "@/art/ad-revenue-calculator";
import { annualPlanDiscountCalculatorArt } from "@/art/annual-plan-discount-calculator";
import { arrCalculatorArt } from "@/art/arr-calculator";
import { backup321Art } from "@/art/backup-321";
import { breakEvenMrrCalculatorArt } from "@/art/break-even-mrr-calculator";
import { caaArt } from "@/art/caa";
import { cacPaybackCalculatorArt } from "@/art/cac-payback-calculator";
import { cephArt } from "@/art/ceph";
import { chmodCalculatorArt } from "@/art/chmod-calculator";
import { churnRateConverterArt } from "@/art/churn-rate-converter";
import { customerAcquisitionCostCalculatorArt } from "@/art/customer-acquisition-cost-calculator";
import { customerChurnCalculatorArt } from "@/art/customer-churn-calculator";
import { customerLifetimeValueCalculatorArt } from "@/art/customer-lifetime-value-calculator";
import { dnsChangeArt } from "@/art/dns-change";
import { dnsLookupArt } from "@/art/dns-lookup";
import { dnsTraceArt } from "@/art/dns-trace";
import { dnssecArt } from "@/art/dnssec";
import { dockerComposeCheckerArt } from "@/art/docker-compose-checker";
import { domainAgeArt } from "@/art/domain-age";
import { domainAvailabilityArt } from "@/art/domain-availability";
import { domainExpiryArt } from "@/art/domain-expiry";
import { domainLookupArt } from "@/art/domain-lookup";
import { domainOwnerArt } from "@/art/domain-owner";
import { domainRegistrarArt } from "@/art/domain-registrar";
import { domainReportArt } from "@/art/domain-report";
import { driveReliabilityArt } from "@/art/drive-reliability";
import { freeTrialConversionCalculatorArt } from "@/art/free-trial-conversion-calculator";
import { ipAsnLookupArt } from "@/art/ip-asn-lookup";
import { isbnBarcodeGeneratorArt } from "@/art/isbn-barcode-generator";
import { kdpBackendKeywordsBuilderArt } from "@/art/kdp-backend-keywords-builder";
import { kdpBookDescriptionFormatterArt } from "@/art/kdp-book-description-formatter";
import { kdpBookSetupCalculatorArt } from "@/art/kdp-book-setup-calculator";
import { kdpBreakEvenAcosCalculatorArt } from "@/art/kdp-break-even-acos-calculator";
import { kdpImageDpiCheckerArt } from "@/art/kdp-image-dpi-checker";
import { kdpMetadataCheckerArt } from "@/art/kdp-metadata-checker";
import { kdpPageCountEstimatorArt } from "@/art/kdp-page-count-estimator";
import { kdpPaymentDateCalculatorArt } from "@/art/kdp-payment-date-calculator";
import { kdpPdfPreflightCheckerArt } from "@/art/kdp-pdf-preflight-checker";
import { kdpRoyaltyCalculatorArt } from "@/art/kdp-royalty-calculator";
import { kdpToolsArt } from "@/art/kdp-tools";
import { kindleUnlimitedKenpEarningsCalculatorArt } from "@/art/kindle-unlimited-kenp-earnings-calculator";
import { ltvCacCalculatorArt } from "@/art/ltv-cac-calculator";
import { lxcIdmapCheckerArt } from "@/art/lxc-idmap-checker";
import { mrrCalculatorArt } from "@/art/mrr-calculator";
import { mrrGoalCalculatorArt } from "@/art/mrr-goal-calculator";
import { mrrWaterfallCalculatorArt } from "@/art/mrr-waterfall-calculator";
import { multiTldArt } from "@/art/multi-tld";
import { nameserverArt } from "@/art/nameserver";
import { netRevenueRetentionCalculatorArt } from "@/art/net-revenue-retention-calculator";
import { pixelsToPrintSizeArt } from "@/art/pixels-to-print-size";
import { publisherToolsArt } from "@/art/publisher-tools";
import { punycodeArt } from "@/art/punycode";
import { raidArt } from "@/art/raid";
import { raidzExpansionArt } from "@/art/raidz-expansion";
import { rebuildArt } from "@/art/rebuild";
import { resticRetentionSimulatorArt } from "@/art/restic-retention-simulator";
import { rsyncFilterTesterArt } from "@/art/rsync-filter-tester";
import { saasGrossMarginCalculatorArt } from "@/art/saas-gross-margin-calculator";
import { saasMetricsCalculatorArt } from "@/art/saas-metrics-calculator";
import { selfHostedAppResourcePlannerArt } from "@/art/self-hosted-app-resource-planner";
import { seriesReadThroughCalculatorArt } from "@/art/series-read-through-calculator";
import { shortcutsCheatsheetGeneratorArt } from "@/art/shortcuts-cheatsheet-generator";
import { shrArt } from "@/art/shr";
import { siteSpotDnsToolsArt } from "@/art/site--spot-dns-tools";
import { siteSpotDockerignoreArt } from "@/art/site--spot-dockerignore";
import { siteSpotDomainToolsArt } from "@/art/site--spot-domain-tools";
import { siteSpotKeyboardShortcutsArt } from "@/art/site--spot-keyboard-shortcuts";
import { siteSpotLabsArt } from "@/art/site--spot-labs";
import { siteSpotNfsFirewallArt } from "@/art/site--spot-nfs-firewall";
import { siteSpotNginxProxyPassArt } from "@/art/site--spot-nginx-proxy-pass";
import { siteSpotSaasToolsArt } from "@/art/site--spot-saas-tools";
import { siteSpotSelfHostAppsArt } from "@/art/site--spot-self-host-apps";
import { siteSpotStorageToolsArt } from "@/art/site--spot-storage-tools";
import { snapraidMergerfsArt } from "@/art/snapraid-mergerfs";
import { soaArt } from "@/art/soa";
import { startupRunwayCalculatorArt } from "@/art/startup-runway-calculator";
import { storageGrowthArt } from "@/art/storage-growth";
import { storageLayoutArt } from "@/art/storage-layout";
import { transferReadinessArt } from "@/art/transfer-readiness";
import { unraidArt } from "@/art/unraid";
import { zfsCapacityArt } from "@/art/zfs-capacity";
import { zfsPaddingArt } from "@/art/zfs-padding";

/** Approved hand-drawn marker art SVGs keyed by database card_art_key. */
const CARD_ART: Readonly<Record<string, string>> = {
  "ad-network-checker": adNetworkCheckerArt,
  "ad-network-requirements-checker": adNetworkRequirementsCheckerArt,
  "ad-revenue-calculator": adRevenueCalculatorArt,
  "annual-plan-discount-calculator": annualPlanDiscountCalculatorArt,
  "arr-calculator": arrCalculatorArt,
  "backup-321": backup321Art,
  "break-even-mrr-calculator": breakEvenMrrCalculatorArt,
  caa: caaArt,
  "cac-payback-calculator": cacPaybackCalculatorArt,
  ceph: cephArt,
  "chmod-calculator": chmodCalculatorArt,
  "churn-rate-converter": churnRateConverterArt,
  "customer-acquisition-cost-calculator": customerAcquisitionCostCalculatorArt,
  "customer-churn-calculator": customerChurnCalculatorArt,
  "customer-lifetime-value-calculator": customerLifetimeValueCalculatorArt,
  "developer-tools": siteSpotLabsArt,
  "dns-change": dnsChangeArt,
  "dns-lookup": dnsLookupArt,
  "dns-tools": siteSpotDnsToolsArt,
  "dns-trace": dnsTraceArt,
  dnssec: dnssecArt,
  "docker-compose-checker": dockerComposeCheckerArt,
  "dockerignore-tester": siteSpotDockerignoreArt,
  "domain-age": domainAgeArt,
  "domain-availability": domainAvailabilityArt,
  "domain-expiry": domainExpiryArt,
  "domain-lookup": domainLookupArt,
  "domain-owner": domainOwnerArt,
  "domain-registrar": domainRegistrarArt,
  "domain-report": domainReportArt,
  "domain-tools": siteSpotDomainToolsArt,
  "drive-reliability": driveReliabilityArt,
  "free-trial-conversion-calculator": freeTrialConversionCalculatorArt,
  "hosting-cloud-tools": siteSpotSelfHostAppsArt,
  "ip-asn-lookup": ipAsnLookupArt,
  "isbn-barcode-generator": isbnBarcodeGeneratorArt,
  "kdp-backend-keywords-builder": kdpBackendKeywordsBuilderArt,
  "kdp-book-description-formatter": kdpBookDescriptionFormatterArt,
  "kdp-book-setup-calculator": kdpBookSetupCalculatorArt,
  "kdp-break-even-acos-calculator": kdpBreakEvenAcosCalculatorArt,
  "kdp-image-dpi-checker": kdpImageDpiCheckerArt,
  "kdp-metadata-checker": kdpMetadataCheckerArt,
  "kdp-page-count-estimator": kdpPageCountEstimatorArt,
  "kdp-payment-date-calculator": kdpPaymentDateCalculatorArt,
  "kdp-pdf-preflight-checker": kdpPdfPreflightCheckerArt,
  "kdp-royalty-calculator": kdpRoyaltyCalculatorArt,
  "kdp-tools": kdpToolsArt,
  "kindle-unlimited-kenp-earnings-calculator": kindleUnlimitedKenpEarningsCalculatorArt,
  "ltv-cac-calculator": ltvCacCalculatorArt,
  "lxc-idmap-checker": lxcIdmapCheckerArt,
  "mrr-calculator": mrrCalculatorArt,
  "mrr-goal-calculator": mrrGoalCalculatorArt,
  "mrr-waterfall-calculator": mrrWaterfallCalculatorArt,
  "multi-tld": multiTldArt,
  nameserver: nameserverArt,
  "net-revenue-retention-calculator": netRevenueRetentionCalculatorArt,
  "nfs-firewall-rules": siteSpotNfsFirewallArt,
  "nginx-proxy-pass-calculator": siteSpotNginxProxyPassArt,
  "pixels-to-print-size": pixelsToPrintSizeArt,
  "productivity-tools": siteSpotKeyboardShortcutsArt,
  "publisher-tools": publisherToolsArt,
  punycode: punycodeArt,
  raid: raidArt,
  "raidz-expansion": raidzExpansionArt,
  rebuild: rebuildArt,
  "restic-retention-simulator": resticRetentionSimulatorArt,
  "rsync-filter-tester": rsyncFilterTesterArt,
  "saas-gross-margin-calculator": saasGrossMarginCalculatorArt,
  "saas-metrics-calculator": saasMetricsCalculatorArt,
  "saas-tools": siteSpotSaasToolsArt,
  "self-hosted-app-resource-planner": selfHostedAppResourcePlannerArt,
  "series-read-through-calculator": seriesReadThroughCalculatorArt,
  "shortcuts-cheatsheet-generator": shortcutsCheatsheetGeneratorArt,
  shr: shrArt,
  "snapraid-mergerfs": snapraidMergerfsArt,
  soa: soaArt,
  "startup-runway-calculator": startupRunwayCalculatorArt,
  "storage-growth": storageGrowthArt,
  "storage-layout": storageLayoutArt,
  "storage-tools": siteSpotStorageToolsArt,
  "transfer-readiness": transferReadinessArt,
  unraid: unraidArt,
  "zfs-capacity": zfsCapacityArt,
  "zfs-padding": zfsPaddingArt,
};

export function getToolCatalogCardArt(key: string | null | undefined): string | null {
  if (!key) return null;
  return CARD_ART[key] ?? null;
}

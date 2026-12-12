# Page tracker

Every page in stack127's page registry (`stack127_pages`), so we can bring them over one at a
time. Built from the database on 2026-12-09: 672 pages, including pages that aren't indexed or
published yet.

How to use it:

- **Working**: tick it when work on the page starts.
- **Done**: tick it when Teja approves the page.
- A row marked "N pages" is one template that makes many pages (for example the 45 network pages).
  It is built once and ticked once.
- **State** is the page's state in stack127 today: Indexed, Not indexed (published but hidden from
  search engines), or Not published (a draft).

## Site pages

| Page    | Address    | Pages | State   | Working | Done |
| ------- | ---------- | ----- | ------- | ------- | ---- |
| Home    | `/`        | 1     | Indexed | [x]     | [ ]  |
| About   | `/about`   | 1     | Indexed | [x]     | [x]  |
| Labs    | `/labs`    | 1     | Indexed | [ ]     | [ ]  |
| Privacy | `/privacy` | 1     | Indexed | [x]     | [x]  |
| Terms   | `/terms`   | 1     | Indexed | [x]     | [x]  |

## Directories

| Page                                          | Address                               | Pages     | State                       | Working | Done |
| --------------------------------------------- | ------------------------------------- | --------- | --------------------------- | ------- | ---- |
| Ad networks                                   | `/ad-networks`                        | 1         | Indexed                     | [x]     | [x]  |
| Niches                                        | `/ad-networks/niches`                 | 1         | Indexed                     | [x]     | [ ]  |
| Stats                                         | `/ad-networks/stats`                  | 1         | Indexed                     | [x]     | [ ]  |
| Network pages                                 | `/ad-networks/[network]`              | 46 pages  | 45 indexed, 1 not published | [x]     | [x]  |
| Niche pages (e.g. Automotive)                 | `/ad-networks/niches/[niche]`         | 20 pages  | Indexed                     | [x]     | [ ]  |
| Launch directories                            | `/launch-directories`                 | 1         | Indexed                     | [ ]     | [ ]  |
| Launch directory pages (e.g. AEO Tools Space) | `/launch-directories/[slug]`          | 156 pages | Not indexed                 | [ ]     | [ ]  |
| Platform fees                                 | `/platform-fees`                      | 1         | Indexed                     | [ ]     | [ ]  |
| Platform fee pages (e.g. 3D models)           | `/platform-fees/[slug]`               | 56 pages  | 48 not published, 8 indexed | [ ]     | [ ]  |
| Self-host apps                                | `/self-host-apps`                     | 1         | Indexed                     | [ ]     | [ ]  |
| Self-host app categories (e.g. AI and ML)     | `/self-host-apps/categories/[slug]`   | 42 pages  | Indexed                     | [ ]     | [ ]  |
| Software licenses                             | `/software-licenses-for-self-hosting` | 1         | Indexed                     | [x]     | [x]  |

## Catalogs

| Page                       | Address                | Pages | State   | Working | Done |
| -------------------------- | ---------------------- | ----- | ------- | ------- | ---- |
| Developer and system tools | `/developer-tools`     | 1     | Indexed | [ ]     | [ ]  |
| DNS tools                  | `/dns-tools`           | 1     | Indexed | [ ]     | [ ]  |
| Domain tools               | `/domain-tools`        | 1     | Indexed | [ ]     | [ ]  |
| Hosting and cloud tools    | `/hosting-cloud-tools` | 1     | Indexed | [ ]     | [ ]  |
| KDP tools                  | `/kdp-tools`           | 1     | Indexed | [ ]     | [ ]  |
| Productivity tools         | `/productivity-tools`  | 1     | Indexed | [ ]     | [ ]  |
| Publisher tools            | `/publisher-tools`     | 1     | Indexed | [ ]     | [ ]  |
| SaaS tools                 | `/saas-tools`          | 1     | Indexed | [ ]     | [ ]  |
| Storage tools              | `/storage-tools`       | 1     | Indexed | [ ]     | [ ]  |

## Courses

| Page                       | Address                                                           | Pages | State   | Working | Done |
| -------------------------- | ----------------------------------------------------------------- | ----- | ------- | ------- | ---- |
| Self-hosting for beginners | `/self-hosting-for-beginners`                                     | 1     | Indexed | [x]     | [x]  |
| Remote access              | `/self-hosting-for-beginners/access-apps-remotely-with-tailscale` | 1     | Indexed | [x]     | [x]  |
| Access at home             | `/self-hosting-for-beginners/access-apps-safely-at-home`          | 1     | Indexed | [x]     | [x]  |
| Backups                    | `/self-hosting-for-beginners/backups-before-serious-apps`         | 1     | Indexed | [x]     | [x]  |
| The basic setup            | `/self-hosting-for-beginners/basic-setup`                         | 1     | Indexed | [x]     | [x]  |
| Best first apps            | `/self-hosting-for-beginners/best-first-apps`                     | 1     | Indexed | [x]     | [x]  |
| Full walkthrough           | `/self-hosting-for-beginners/full-walkthrough`                    | 1     | Indexed | [x]     | [x]  |
| Meet Docker                | `/self-hosting-for-beginners/install-docker`                      | 1     | Indexed | [x]     | [x]  |
| Install first app          | `/self-hosting-for-beginners/install-your-first-app`              | 1     | Indexed | [x]     | [x]  |
| Install the OS             | `/self-hosting-for-beginners/install-your-os`                     | 1     | Indexed | [x]     | [x]  |
| Linux + SSH                | `/self-hosting-for-beginners/linux-ssh-basics`                    | 1     | Indexed | [x]     | [x]  |
| Pick a server              | `/self-hosting-for-beginners/pick-your-first-server`              | 1     | Indexed | [x]     | [x]  |
| Pick an OS                 | `/self-hosting-for-beginners/pick-your-operating-system`          | 1     | Indexed | [x]     | [x]  |
| Storage & volumes          | `/self-hosting-for-beginners/storage-and-volumes`                 | 1     | Indexed | [x]     | [x]  |
| Docker Compose             | `/self-hosting-for-beginners/understand-docker-compose`           | 1     | Indexed | [x]     | [x]  |
| What I host                | `/self-hosting-for-beginners/what-you-can-host`                   | 1     | Indexed | [x]     | [x]  |

## Tools

| Page                                      | Address                                      | Pages | State   | Working | Done |
| ----------------------------------------- | -------------------------------------------- | ----- | ------- | ------- | ---- |
| Ad network checker                        | `/ad-network-checker`                        | 1     | Indexed | [x]     | [x]  |
| Ad network requirements                   | `/ad-network-requirements-checker`           | 1     | Indexed | [x]     | [x]  |
| Ad revenue calculator                     | `/ad-revenue-calculator`                     | 1     | Indexed | [x]     | [x]  |
| Annual plan discount                      | `/annual-plan-discount-calculator`           | 1     | Indexed | [x]     | [x]  |
| ARR calculator (upgrade)                  | `/arr-calculator`                            | 1     | Indexed | [x]     | [x]  |
| Backup 3-2-1 calculator                   | `/backup-321-calculator`                     | 1     | Indexed | [x]     | [x]  |
| Break-even MRR calculator                 | `/break-even-mrr-calculator`                 | 1     | Indexed | [x]     | [x]  |
| CAA Policy Checker                        | `/caa-checker`                               | 1     | Indexed | [x]     | [x]  |
| CAC payback calculator                    | `/cac-payback-calculator`                    | 1     | Indexed | [x]     | [x]  |
| Ceph capacity planner                     | `/ceph-capacity-calculator`                  | 1     | Indexed | [x]     | [x]  |
| Chmod calculator                          | `/chmod-calculator`                          | 1     | Indexed | [x]     | [x]  |
| Churn rate converter                      | `/churn-rate-converter`                      | 1     | Indexed | [x]     | [x]  |
| Customer acquisition cost calculator      | `/customer-acquisition-cost-calculator`      | 1     | Indexed | [x]     | [x]  |
| Customer churn calculator (upgrade)       | `/customer-churn-calculator`                 | 1     | Indexed | [x]     | [x]  |
| Customer lifetime value calculator        | `/customer-lifetime-value-calculator`        | 1     | Indexed | [x]     | [x]  |
| DNS Change Checker                        | `/dns-change-checker`                        | 1     | Indexed | [x]     | [x]  |
| DNS lookup                                | `/dns-lookup`                                | 1     | Indexed | [x]     | [x]  |
| DNSSEC Chain Checker                      | `/dnssec-checker`                            | 1     | Indexed | [x]     | [x]  |
| DNS Trace Explorer                        | `/dns-trace`                                 | 1     | Indexed | [x]     | [x]  |
| Docker Compose checker                    | `/docker-compose-checker`                    | 1     | Indexed | [x]     | [x]  |
| .dockerignore tester                      | `/dockerignore-tester`                       | 1     | Indexed | [x]     | [x]  |
| Domain Age Checker                        | `/domain-age`                                | 1     | Indexed | [x]     | [x]  |
| Domain Availability Checker               | `/domain-availability`                       | 1     | Indexed | [x]     | [x]  |
| Domain Expiry Checker                     | `/domain-expiry`                             | 1     | Indexed | [x]     | [x]  |
| Domain Registration Lookup                | `/domain-lookup`                             | 1     | Indexed | [x]     | [x]  |
| Domain Registrant Lookup                  | `/domain-owner`                              | 1     | Indexed | [x]     | [x]  |
| Registrar Lookup                          | `/domain-registrar`                          | 1     | Indexed | [x]     | [x]  |
| Domain Registration Report                | `/domain-report`                             | 1     | Indexed | [x]     | [x]  |
| Drive reliability explorer                | `/drive-reliability`                         | 1     | Indexed | [x]     | [x]  |
| Free trial conversion                     | `/free-trial-conversion-calculator`          | 1     | Indexed | [x]     | [x]  |
| IP and ASN lookup                         | `/ip-asn-lookup`                             | 1     | Indexed | [x]     | [x]  |
| ISBN barcode generator                    | `/isbn-barcode-generator`                    | 1     | Indexed | [x]     | [x]  |
| KDP backend keywords builder              | `/kdp-backend-keywords-builder`              | 1     | Indexed | [x]     | [x]  |
| KDP book description formatter            | `/kdp-book-description-formatter`            | 1     | Indexed | [x]     | [x]  |
| KDP book setup calculator                 | `/kdp-book-setup-calculator`                 | 1     | Indexed | [x]     | [x]  |
| KDP Break-Even ACoS Calculator (upgrade)  | `/kdp-break-even-acos-calculator`            | 1     | Indexed | [x]     | [x]  |
| KDP image DPI checker                     | `/kdp-image-dpi-checker`                     | 1     | Indexed | [x]     | [x]  |
| KDP metadata checker (absorbs title)      | `/kdp-metadata-checker`                      | 1     | Indexed | [x]     | [x]  |
| KDP page count estimator (upgrade)        | `/kdp-page-count-estimator`                  | 1     | Indexed | [x]     | [x]  |
| KDP payment date calculator (upgrade)     | `/kdp-payment-date-calculator`               | 1     | Indexed | [x]     | [x]  |
| KDP PDF preflight checker                 | `/kdp-pdf-preflight-checker`                 | 1     | Indexed | [x]     | [x]  |
| KDP royalty calculator (absorbs price)    | `/kdp-royalty-calculator`                    | 1     | Indexed | [x]     | [x]  |
| Kindle Unlimited KENP Earnings Calculator | `/kindle-unlimited-kenp-earnings-calculator` | 1     | Indexed | [x]     | [x]  |
| LTV:CAC calculator                        | `/ltv-cac-calculator`                        | 1     | Indexed | [x]     | [x]  |
| LXC ID mapping checker                    | `/lxc-idmap-checker`                         | 1     | Indexed | [x]     | [x]  |
| MRR calculator                            | `/mrr-calculator`                            | 1     | Indexed | [x]     | [x]  |
| MRR goal                                  | `/mrr-goal-calculator`                       | 1     | Indexed | [x]     | [x]  |
| MRR waterfall calculator                  | `/mrr-waterfall-calculator`                  | 1     | Indexed | [x]     | [x]  |
| Multi-TLD Availability                    | `/multi-tld-availability`                    | 1     | Indexed | [x]     | [x]  |
| Nameserver Delegation Checker             | `/nameserver-checker`                        | 1     | Indexed | [x]     | [x]  |
| Net Revenue Retention Calculator          | `/net-revenue-retention-calculator`          | 1     | Indexed | [x]     | [x]  |
| NFS firewall planner                      | `/nfs-firewall-rules`                        | 1     | Indexed | [x]     | [x]  |
| NGINX proxy_pass calculator               | `/nginx-proxy-pass-calculator`               | 1     | Indexed | [x]     | [x]  |
| Pixels to print size                      | `/pixels-to-print-size-calculator`           | 1     | Indexed | [x]     | [x]  |
| Punycode and IDN Converter                | `/punycode-converter`                        | 1     | Indexed | [x]     | [x]  |
| RAID calculator                           | `/raid-calculator`                           | 1     | Indexed | [x]     | [x]  |
| RAIDZ expansion                           | `/raidz-expansion-planner`                   | 1     | Indexed | [x]     | [x]  |
| Rebuild calculator                        | `/rebuild-calculator`                        | 1     | Indexed | [x]     | [x]  |
| Restic retention simulator                | `/restic-retention-simulator`                | 1     | Indexed | [x]     | [x]  |
| Rsync filter tester                       | `/rsync-filter-tester`                       | 1     | Indexed | [x]     | [x]  |
| SaaS gross margin calculator              | `/saas-gross-margin-calculator`              | 1     | Indexed | [x]     | [x]  |
| SaaS metrics calculator (absorbs ARPU)    | `/saas-metrics-calculator`                   | 1     | Indexed | [x]     | [x]  |
| Self-hosted app resource planner          | `/self-hosted-app-resource-planner`          | 1     | Indexed | [x]     | [x]  |
| KDP series read-through calculator        | `/series-read-through-calculator`            | 1     | Indexed | [x]     | [x]  |
| Keyboard shortcuts cheat sheet generator  | `/shortcuts-cheatsheet-generator`            | 1     | Indexed | [x]     | [x]  |
| SHR capacity calculator                   | `/shr-calculator`                            | 1     | Indexed | [x]     | [x]  |
| Snapraid and mergerfs planner             | `/snapraid-mergerfs-planner`                 | 1     | Indexed | [x]     | [x]  |
| SOA Consistency Checker                   | `/soa-checker`                               | 1     | Indexed | [x]     | [x]  |
| Startup runway calculator (absorbs burn)  | `/startup-runway-calculator`                 | 1     | Indexed | [x]     | [x]  |
| Storage growth planner                    | `/storage-growth-planner`                    | 1     | Indexed | [x]     | [x]  |
| Storage layout advisor                    | `/storage-layout-advisor`                    | 1     | Indexed | [x]     | [x]  |
| Domain Transfer Readiness                 | `/transfer-readiness`                        | 1     | Indexed | [x]     | [x]  |
| Unraid calculator                         | `/unraid-calculator`                         | 1     | Indexed | [x]     | [x]  |
| ZFS capacity calculator                   | `/zfs-capacity-calculator`                   | 1     | Indexed | [x]     | [x]  |
| ZFS padding calculator                    | `/zfs-padding-calculator`                    | 1     | Indexed | [x]     | [x]  |

## Not doing

Pages we are removing or merging into stronger tools, so they won't be brought over as standalone pages.

| Page                                      | Address                             | Pages     | State       | Plan                                        |
| ----------------------------------------- | ----------------------------------- | --------- | ----------- | ------------------------------------------- |
| Keyboard shortcuts                        | `/keyboard-shortcuts`               | 1         | Indexed     | Remove (decide 404 vs redirect at cutover)  |
| Keyboard shortcut pages (e.g. 1Password)  | `/keyboard-shortcuts/[slug]`        | 218 pages | Not indexed | Remove (decide 404 vs redirect at cutover)  |
| ARPU / ARPA calculator                    | `/arpu-arpa-calculator`             | 1         | Indexed     | Merge into `/saas-metrics-calculator` (301) |
| Burn multiple calculator                  | `/burn-multiple-calculator`         | 1         | Indexed     | Merge into `/startup-runway-calculator` (301) |
| KDP book title analyzer                   | `/kdp-book-title-analyzer`          | 1         | Indexed     | Merge into `/kdp-metadata-checker` (301)    |
| KDP Minimum List Price Calculator         | `/kdp-minimum-list-price-calculator`| 1         | Indexed     | Merge into `/kdp-royalty-calculator` (301)  |
| KDP Price & Profit Calculator             | `/kdp-price-profit-calculator`      | 1         | Indexed     | Merge into `/kdp-royalty-calculator` (301)  |
| Revenue Churn Calculator                  | `/revenue-churn-calculator`         | 1         | Indexed     | Merge into `/customer-churn-calculator` (301) |
| CLI apps                                  | `/cli-apps`                         | 1         | Indexed     | Remove (low edge vs awesome-cli-apps / terminaltrove) |
| CLI app categories (e.g. AI and agents)   | `/cli-apps/categories/[slug]`       | 12 pages  | Indexed     | Remove (low edge vs awesome-cli-apps / terminaltrove) |
| Domain status codes                       | `/epp-status-codes`                 | 1         | Indexed     | Remove (static ICANN codes; tools explain inline) |
| TLD Directory                             | `/tld-directory`                    | 1         | Indexed     | Remove (static IANA list; JSON still powers domain tools) |

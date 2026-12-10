import { useState } from "react";
import { ArrowUpRight, ChevronRight, Star } from "lucide-react";

function AppIconThumb({ item, sizeClass = "w-13 h-13", roundedClass = "rounded-[13px]" }) {
  return (
    <img
      src={item.icon}
      alt={item.name}
      draggable={false}
      className={`${sizeClass} ${roundedClass} shrink-0 shadow-sm ${
        item.roundedSquircle
          ? "object-cover ring-1 ring-black/10 dark:ring-white/15"
          : "object-contain"
      }`}
    />
  );
}

function AppRowCard({ item, onSelect, onLaunch }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(item);
        }
      }}
      className="group flex items-center justify-between gap-3 p-2.5 rounded-[14px] hover:bg-black/[0.045] dark:hover:bg-white/[0.06] transition-colors cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#0a84ff]"
    >
      <div className="flex items-center gap-3 min-w-0">
        <AppIconThumb item={item} sizeClass="w-12 h-12" roundedClass="rounded-[12px]" />
        <div className="min-w-0">
          <div className="text-[13px] font-semibold truncate group-hover:text-[#0a84ff] transition-colors">
            {item.name}
          </div>
          <div className="text-[11px] opacity-65 line-clamp-1 mt-0.5">{item.subtitle}</div>
          <div className="flex items-center gap-1.5 text-[10px] opacity-55 mt-0.5">
            <span>{item.category}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-0.5">
              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
              {item.rating}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onLaunch(item);
        }}
        className="px-3.5 py-1 rounded-full bg-[#0a84ff]/14 text-[#0a84ff] hover:bg-[#0a84ff] hover:text-white text-[11.5px] font-bold tracking-wide transition-colors shrink-0"
      >
        OPEN
      </button>
    </div>
  );
}

function ProjectCoverCard({ item, onSelect, onLaunch }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(item);
        }
      }}
      className="group rounded-[18px] border border-[var(--os-separator)] bg-white/75 dark:bg-white/[0.04] overflow-hidden flex flex-col hover:border-[#0a84ff]/50 hover:shadow-lg transition-all cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#0a84ff]"
    >
      <div className="relative h-40 overflow-hidden bg-slate-900">
        <img
          src={item.coverImage}
          alt={item.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md text-white text-[10px] font-semibold uppercase tracking-wider">
          {item.category}
        </div>
        {item.liveUrl && (
          <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-emerald-500/90 text-white text-[10px] font-semibold inline-flex items-center gap-0.5">
            <span>Live</span>
            <ArrowUpRight className="w-2.5 h-2.5" />
          </div>
        )}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-2.5">
          <AppIconThumb item={item} sizeClass="w-10 h-10" roundedClass="rounded-[10px]" />
          <div className="min-w-0 text-white">
            <div className="text-[14px] font-bold truncate drop-shadow-sm">{item.name}</div>
            <div className="text-[11px] text-white/80 truncate">{item.platform}</div>
          </div>
        </div>
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <p className="text-[12px] opacity-80 line-clamp-2 leading-relaxed">
            {item.summary || item.subtitle}
          </p>
          {item.techStack?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {item.techStack.slice(0, 3).map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.09] text-[10.5px] font-medium"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--os-separator)]">
          <span className="text-[11px] font-medium text-[#0a84ff] inline-flex items-center gap-0.5 group-hover:underline">
            <span>View Details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLaunch(item);
            }}
            className="px-3.5 py-1 rounded-full bg-[#0a84ff] text-white text-[11px] font-bold hover:brightness-110 transition-all"
          >
            {item.launchLabel || "OPEN"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AppStoreDiscoverView({
  heading,
  activeTab,
  searchQuery,
  projects,
  systemApps,
  filteredItems,
  onSelectItem,
  onLaunchItem,
  onNavigateTab,
}) {
  const heroPool = projects.slice(0, 4);
  const [heroIndex, setHeroIndex] = useState(0);
  const activeHero = heroPool[heroIndex % Math.max(1, heroPool.length)] || projects[0];

  const spotlightCards = projects
    .filter((p) => p.id !== activeHero?.id)
    .slice(0, 3);

  const isDiscover = activeTab === "discover" && !searchQuery.trim();
  const filteredProjects = filteredItems.filter((i) => i.kind === "project");
  const filteredSystem = filteredItems.filter((i) => i.kind === "system");

  return (
    <div className="flex-1 overflow-y-auto os-scroll px-5 sm:px-7 pb-8 space-y-7">
      {/* Page Heading */}
      <div className="flex items-end justify-between gap-3 pt-1 border-b border-[var(--os-separator)] pb-3">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight leading-none">
            {heading}
          </h1>
          {searchQuery.trim() && (
            <p className="text-[12px] opacity-65 mt-1.5">
              {filteredItems.length} result{filteredItems.length === 1 ? "" : "s"} for &ldquo;{searchQuery.trim()}&rdquo;
            </p>
          )}
        </div>

        {isDiscover && heroPool.length > 1 && (
          <div className="flex items-center gap-1.5 pb-0.5">
            {heroPool.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setHeroIndex(idx)}
                aria-label={`Feature ${p.name}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === heroIndex % heroPool.length
                    ? "w-5 bg-[#0a84ff]"
                    : "w-1.5 bg-black/20 dark:bg-white/25 hover:bg-black/40 dark:hover:bg-white/45"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Discover View (Hero + 3 Spotlight Cards + App Grids) */}
      {isDiscover ? (
        <>
          {activeHero && (
            <div
              role="button"
              tabIndex={0}
              onClick={() => onSelectItem(activeHero)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectItem(activeHero);
                }
              }}
              className="group relative rounded-[18px] overflow-hidden border border-black/10 dark:border-white/12 shadow-xl cursor-pointer grid grid-cols-1 md:grid-cols-[1fr_1.35fr] min-h-[228px] bg-[#0f172a] text-white text-left focus-visible:outline-2 focus-visible:outline-[#0a84ff]"
            >
              {/* Left Atmospheric Gradient Info Panel */}
              <div className="relative z-10 p-5 sm:p-6 flex flex-col justify-between bg-gradient-to-br from-[#1d2b4f] via-[#131d38] to-[#0c1224]">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                    <span>FEATURED PROJECT</span>
                    <span>·</span>
                    <span>{activeHero.category}</span>
                  </div>
                  <h2 className="text-[21px] sm:text-[24px] font-bold leading-tight">
                    {activeHero.name}
                  </h2>
                  <p className="text-[12.5px] text-white/80 line-clamp-2 leading-relaxed">
                    {activeHero.summary || activeHero.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 pt-4">
                  <AppIconThumb
                    item={activeHero}
                    sizeClass="w-9 h-9"
                    roundedClass="rounded-[9px]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] font-semibold truncate">
                      {activeHero.liveUrl
                        ? activeHero.liveUrl.replace(/^https?:\/\//, "")
                        : activeHero.platform}
                    </div>
                    <div className="text-[10px] text-white/60 truncate">
                      Click card for cover & details
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLaunchItem(activeHero);
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-white text-[#0b1220] hover:bg-sky-100 text-[11.5px] font-bold shrink-0 transition-colors"
                  >
                    {activeHero.launchLabel || "OPEN"}
                  </button>
                </div>
              </div>

              {/* Right Cover Photo Showcase */}
              <div className="relative min-h-[170px] md:min-h-full overflow-hidden bg-[#0b1328]">
                <img
                  src={activeHero.coverImage}
                  alt={activeHero.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0c1224]/60 via-transparent to-transparent md:block hidden" />
              </div>
            </div>
          )}

          {/* Spotlight Cards */}
          {spotlightCards.length > 0 && (
            <div
              className={`grid grid-cols-1 ${
                spotlightCards.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"
              } gap-3.5`}
            >
              {spotlightCards.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onSelectItem(proj)}
                  className="group rounded-[15px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.045] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] p-4 flex items-center justify-between gap-3 text-left transition-all hover:border-[#0a84ff]/45"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-55">
                      {proj.category}
                    </div>
                    <div className="text-[15px] font-bold leading-snug truncate group-hover:text-[#0a84ff] transition-colors">
                      {proj.name}
                    </div>
                    <div className="text-[11.5px] opacity-65 line-clamp-2">
                      {proj.subtitle}
                    </div>
                  </div>
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#0a84ff]/20 to-indigo-500/20 border border-black/8 dark:border-white/15 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                    <AppIconThumb
                      item={proj}
                      sizeClass="w-12 h-12"
                      roundedClass="rounded-[12px]"
                    />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Portfolio Projects Section (Cover Cards) */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[17px] font-bold tracking-tight">
                  Featured Engineering Projects
                </h3>
                <p className="text-[11.5px] opacity-60">
                  Click any project to view its cover gallery, architecture &amp; live demo
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("projects")}
                className="text-[12px] font-semibold text-[#0a84ff] hover:underline shrink-0"
              >
                See All
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.slice(0, 6).map((proj) => (
                <ProjectCoverCard
                  key={proj.id}
                  item={proj}
                  onSelect={onSelectItem}
                  onLaunch={onLaunchItem}
                />
              ))}
            </div>
          </section>

          {/* Core macOS Apps Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold tracking-tight">
                Essential Portfolio Apps
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab("system")}
                className="text-[12px] font-semibold text-[#0a84ff] hover:underline shrink-0"
              >
                See All
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5">
              {systemApps.slice(0, 6).map((app) => (
                <AppRowCard
                  key={app.id}
                  item={app}
                  onSelect={onSelectItem}
                  onLaunch={onLaunchItem}
                />
              ))}
            </div>
          </section>
        </>
      ) : (
        /* Category / Search Results View */
        <div className="space-y-6">
          {filteredItems.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="text-[15px] font-semibold">No matching projects or apps</p>
              <p className="text-[12.5px] opacity-65">
                Try searching for Faceonn, Jikeleza, WebRTC, React Native, or Safari.
              </p>
            </div>
          ) : (
            <>
              {filteredProjects.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-[15px] font-bold opacity-85">
                    Projects ({filteredProjects.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredProjects.map((proj) => (
                      <ProjectCoverCard
                        key={proj.id}
                        item={proj}
                        onSelect={onSelectItem}
                        onLaunch={onLaunchItem}
                      />
                    ))}
                  </div>
                </section>
              )}

              {filteredSystem.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-[15px] font-bold opacity-85">
                    macOS Portfolio Apps ({filteredSystem.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5">
                    {filteredSystem.map((app) => (
                      <AppRowCard
                        key={app.id}
                        item={app}
                        onSelect={onSelectItem}
                        onLaunch={onLaunchItem}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

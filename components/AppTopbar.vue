<template>
  <header class="flex items-center gap-4 border-b border-white/5 px-6 py-4">
    <div class="flex items-center gap-2.5">
      <div class="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-glow">
        <AppIcon name="translate2" :size="20" />
      </div>
      <span class="text-lg font-extrabold tracking-tight">
        Li<span class="text-brand-400">Translate</span>
      </span>
    </div>

    <div class="relative mx-auto hidden w-full max-w-sm md:block">
      <AppIcon name="search" :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
      <input class="field !py-2 pl-9" placeholder="Search projects…" />
    </div>

    <div class="ml-auto flex items-center gap-3">
      <button class="btn-ghost !py-2 text-xs"><AppIcon name="upgrade" :size="14" class="text-amber-300" /> Upgrade</button>
      <button class="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-gray-300 hover:bg-white/10"><AppIcon name="help" :size="17" /></button>
      <button class="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-gray-300 hover:bg-white/10"><AppIcon name="bell" :size="17" /></button>
      <div class="flex items-center gap-2 rounded-xl bg-white/5 py-1.5 pl-1.5 pr-3">
        <div class="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold">LT</div>
        <span class="hidden text-sm font-medium sm:block">Studio</span>
      </div>
    </div>
  </header>
</template>

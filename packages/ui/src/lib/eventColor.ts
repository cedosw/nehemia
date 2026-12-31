export const eventColors = ['salbei', 'himmel', 'ton', 'honig', 'flieder', 'rose', 'lagune', 'stein'] as const

export type EventColor = (typeof eventColors)[number]

export const eventColorSurfaceClasses: Record<EventColor, string> = {
    salbei: 'bg-art-salbei text-art-salbei-foreground',
    himmel: 'bg-art-himmel text-art-himmel-foreground',
    ton: 'bg-art-ton text-art-ton-foreground',
    honig: 'bg-art-honig text-art-honig-foreground',
    flieder: 'bg-art-flieder text-art-flieder-foreground',
    rose: 'bg-art-rose text-art-rose-foreground',
    lagune: 'bg-art-lagune text-art-lagune-foreground',
    stein: 'bg-art-stein text-art-stein-foreground',
}

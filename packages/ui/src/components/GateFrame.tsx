import drawings from '@repo/design-tokens/drawings'
import { type CSSProperties, type ReactNode, useId } from 'react'
import { type DrawingToken, drawingFillClass } from '@repo/ui/lib/drawingFillClass'
import { cn } from '@repo/ui/lib/utils'

const { wallStone, gateArch } = drawings
const colors = gateArch.colors as Record<keyof typeof gateArch.colors, DrawingToken>

type Gate = typeof gateArch.wide

const narrowWallScale = 0.576
const narrowViewportMargin = 16
const wideViewportMargin = 32
const pillarStonesPerSide = 60

const outerToCard = (gate: Gate) => gate.outerRadius / gate.cardRadius
const rounded = (number: number) => Number(number.toFixed(4))

function cardWidth(gate: Gate, viewportMargin: number) {
    return `min(${2 * gate.cardRadius}px, calc((100vw - ${viewportMargin}px) * ${rounded(1 / outerToCard(gate))}))`
}

// Die Maße hängen alle an der Breite der Karte, damit das Tor mit ihr wächst und schrumpft.
const measures = {
    '--karte-schmal': cardWidth(gateArch.narrow, narrowViewportMargin),
    '--karte-breit': cardWidth(gateArch.wide, wideViewportMargin),
    '--rand-anteil-schmal': rounded((outerToCard(gateArch.narrow) - 1) / 2),
    '--rand-anteil-breit': rounded((outerToCard(gateArch.wide) - 1) / 2),
} as CSSProperties

function Wall({ scale, className }: { scale: number; className: string }) {
    const patternId = useId()
    const width = wallStone.width * scale
    const height = wallStone.height * scale
    const pitch = { x: width + wallStone.gap * scale, y: height + wallStone.gap * scale }
    const stones = [
        [0, 0],
        [pitch.x / 2, pitch.y],
        [-pitch.x / 2, pitch.y],
    ]
    return (
        <svg aria-hidden="true" focusable="false" className={cn('pointer-events-none absolute inset-0 -z-10 h-full w-full', className)}>
            <pattern id={patternId} patternUnits="userSpaceOnUse" x="50%" y="100%" width={pitch.x} height={2 * pitch.y}>
                {stones.map(([x, y]) => (
                    <rect key={`${x} ${y}`} x={x} y={y} width={width} height={height} rx={wallStone.radius} className="fill-mauer" />
                ))}
            </pattern>
            <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
    )
}

function voussoirPath({ innerRadius, outerRadius, voussoirs }: Gate, index: number) {
    const point = (radius: number, degrees: number) => {
        const radians = (degrees * Math.PI) / 180
        return `${rounded(radius * Math.cos(radians))} ${rounded(-radius * Math.sin(radians))}`
    }
    const slot = 180 / voussoirs
    const start = index * slot + gateArch.jointDegrees / 2
    const end = (index + 1) * slot - gateArch.jointDegrees / 2
    return (
        `M${point(outerRadius, start)}A${outerRadius} ${outerRadius} 0 0 0 ${point(outerRadius, end)}` +
        `L${point(innerRadius, end)}A${innerRadius} ${innerRadius} 0 0 1 ${point(innerRadius, start)}Z`
    )
}

function voussoirColor({ voussoirs }: Gate, index: number) {
    if (index === (voussoirs - 1) / 2) return colors.keystone
    return Math.min(index, voussoirs - 1 - index) % 2 === 0 ? colors.stone : colors.alternate
}

/** Torbogen und Pfeiler. Hinter ihnen liegt ein Streifen in der Farbe der Fugen, der die Mauer von der Karte trennt. */
function Arch({ gate, className }: { gate: Gate; className: string }) {
    const { cardRadius, innerRadius, outerRadius, voussoirs, pillarStone } = gate
    const halo = outerRadius + pillarStone.gap
    const stoneWidth = outerRadius - innerRadius
    const pitch = pillarStone.height + pillarStone.gap
    const horizontal = {
        left: `calc(var(--karte) * ${rounded((cardRadius - halo) / (2 * cardRadius))})`,
        width: `calc(var(--karte) * ${rounded(halo / cardRadius)})`,
    }
    return (
        <div aria-hidden="true" className={cn('pointer-events-none', className)}>
            <svg
                viewBox={`${-halo} ${-halo} ${2 * halo} ${halo}`}
                focusable="false"
                className="absolute"
                style={{ ...horizontal, top: `calc(var(--karte) * ${rounded((cardRadius - halo) / (2 * cardRadius))})` }}
            >
                <path d={`M${-halo} 0A${halo} ${halo} 0 0 1 ${halo} 0Z`} className={drawingFillClass(colors.joint)} />
                {Array.from({ length: voussoirs }, (_, index) => (
                    <path key={index} d={voussoirPath(gate, index)} className={drawingFillClass(voussoirColor(gate, index))} />
                ))}
            </svg>
            <svg
                viewBox={`${-halo} 0 ${2 * halo} ${pillarStonesPerSide * pitch}`}
                preserveAspectRatio="xMidYMin slice"
                focusable="false"
                className="absolute top-[calc(var(--karte)/2)] h-[calc(100%-var(--karte)/2)]"
                style={horizontal}
            >
                {[-halo, cardRadius].map((x) => (
                    <rect key={x} x={x} width={halo - cardRadius} height="100%" className={drawingFillClass(colors.joint)} />
                ))}
                {[-outerRadius, innerRadius].map((x) =>
                    Array.from({ length: pillarStonesPerSide }, (_, index) => (
                        <rect
                            key={`${x} ${index}`}
                            x={x}
                            y={pillarStone.gap / 2 + index * pitch}
                            width={stoneWidth}
                            height={pillarStone.height}
                            className={drawingFillClass(index % 2 === 0 ? colors.stone : colors.alternate)}
                        />
                    ))
                )}
            </svg>
        </div>
    )
}

export function GateFrame({ children }: { children: ReactNode }) {
    return (
        <div data-slot="gate-frame" className="relative isolate flex min-h-dvh flex-col items-center justify-end overflow-hidden bg-saarwasser">
            <Wall scale={narrowWallScale} className="[mask-image:radial-gradient(ellipse_540px_1000px_at_50%_100%,black_37%,transparent)] sm:hidden" />
            <Wall scale={1} className="[mask-image:radial-gradient(ellipse_870px_1100px_at_50%_100%,black_36%,transparent)] max-sm:hidden" />
            <div
                style={measures}
                className="relative mt-[calc(var(--rand)+24px)] w-(--karte) [--karte:var(--karte-schmal)] [--rand:calc(var(--karte)*var(--rand-anteil-schmal))] sm:[--karte:var(--karte-breit)] sm:[--rand:calc(var(--karte)*var(--rand-anteil-breit))]"
            >
                <Arch gate={gateArch.narrow} className="sm:hidden" />
                <Arch gate={gateArch.wide} className="max-sm:hidden" />
                <main className="relative rounded-t-[calc(var(--karte)/2)] bg-card px-[max(16px,calc((var(--karte)-300px)/2))] pt-[calc(var(--karte)*0.17)] pb-7 sm:px-[max(16px,calc((var(--karte)-336px)/2))] sm:pb-9">
                    {children}
                </main>
            </div>
        </div>
    )
}

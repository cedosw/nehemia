export function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block space-y-1 text-sm font-medium">
            <span>{label}</span>
            {children}
        </label>
    )
}

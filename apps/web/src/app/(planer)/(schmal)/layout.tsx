export default function SchmalLayout({ children }: LayoutProps<'/'>) {
    return <div className="[--page-width:72rem]">{children}</div>
}

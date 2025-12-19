import "./globals.css";
import React from "react";

export default function RootLayout({
                                       children,
                                   }: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
        <body className="bg-neutral-900 text-neutral-200 font-sans">
        {children}
        </body>
        </html>
    );
}
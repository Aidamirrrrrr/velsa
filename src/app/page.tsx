import type { Metadata } from "next";
import Image from "next/image";
import styles from "./page.module.css";

export const metadata: Metadata = {
    alternates: { canonical: "/" },
};

export default function Home() {
    return (
        <div className={styles.page}>
            <div className={styles["page__main"]}>
                <Image
                    className={styles["page__logo"]}
                    src="/next.svg"
                    alt="Next.js logo"
                    width={100}
                    height={20}
                    priority
                />
                <div className={styles["page__intro"]}>
                    <h1>
                        To get started, edit the{" "}
                        <code className={styles["page__code"]}>page.tsx</code> file.
                    </h1>
                    <p>
                        Looking for a starting point or more instructions? Head over to{" "}
                        <a
                            href="https://vercel.com/templates?framework=next.js&utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Templates
                        </a>{" "}
                        or the{" "}
                        <a
                            href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Learning
                        </a>{" "}
                        center.
                    </p>
                </div>
                <div className={styles["page__ctas"]}>
                    <a
                        className={styles["page__cta-primary"]}
                        href="https://vercel.com/new?utm_source=create-next-app&utm_medium=appdir-template&utm_campaign=create-next-app"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <Image
                            className={styles["page__logo"]}
                            src="/vercel.svg"
                            alt="Vercel logomark"
                            width={16}
                            height={14}
                        />
                        Deploy Now
                    </a>
                    <a
                        className={styles["page__cta-secondary"]}
                        href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template&utm_campaign=create-next-app"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Documentation
                    </a>
                </div>
            </div>
        </div>
    );
}

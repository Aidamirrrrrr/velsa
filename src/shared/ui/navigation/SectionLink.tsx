import NextLink from "next/link";
import type { ComponentProps } from "react";

type SectionLinkProps = Pick<ComponentProps<"a">, "className" | "children" | "onClick"> & {
    href: string;
};

/** Next прокручивает к якорю без перевода фокуса. Для таких ссылок нужна навигация браузера. */
export function SectionLink(props: SectionLinkProps) {
    return props.href.includes("#") ? <a {...props} /> : <NextLink {...props} />;
}

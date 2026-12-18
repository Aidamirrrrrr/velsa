import NextLink from "next/link";
import { sessionDigest } from "@/shared/api/customerSession";
import { prisma } from "@/shared/api/prisma";
import { statusText } from "@/shared/lib/orderStatus";
import { formatPrice } from "@/shared/lib/format";
import { Link } from "@/shared/ui";
import { customerWorkspace } from "../api/repository";
import { Addresses } from "./Addresses";
import styles from "./Workspace.module.css";

export async function Workspace({ page }: { page: number }) {
    const data = await customerWorkspace(prisma, await sessionDigest(), page);
    if (!data) return null;
    return (
        <>
            {data.staff && (
                <Link href="/staff" variant="secondary" prefetch={false}>
                    Рабочий кабинет
                </Link>
            )}
            <section className={styles.workspace} aria-labelledby="account-orders">
                <h2 id="account-orders">Мои заказы</h2>
                {!data.orders.length && (
                    <p>
                        {data.page === 1
                            ? "Здесь появятся заказы, оформленные после входа в аккаунт."
                            : "На этой странице больше нет заказов."}
                    </p>
                )}
                {data.orders.map((order) => (
                    <details key={order.id}>
                        <summary>
                            № {order.id} · {statusText("order", order.status)} ·{" "}
                            {formatPrice(order.total)}
                        </summary>
                        <p>
                            {order.createdAt.toLocaleDateString("ru-RU", {
                                timeZone: "Europe/Moscow",
                            })}
                        </p>
                        <ul>
                            {order.items.map((item) => (
                                <li key={item.id}>
                                    {item.name}
                                    {item.size ? ", " + item.size : ""} · {item.quantity} ×{" "}
                                    {formatPrice(item.price)}
                                    {item.preorder ? " · Предзаказ" : ""}
                                </li>
                            ))}
                        </ul>
                        {order.address && <p>Адрес: {order.address}</p>}
                        {order.delivery && <p>Доставка: {order.delivery}</p>}
                        {order.payment && <p>Оплата: {order.payment}</p>}
                    </details>
                ))}
                {(data.page > 1 || data.more) && (
                    <nav aria-label="Страницы заказов">
                        {data.page > 1 && (
                            <NextLink href={"/account?page=" + (data.page - 1)}>
                                Предыдущие
                            </NextLink>
                        )}
                        {data.more && (
                            <NextLink href={"/account?page=" + (data.page + 1)}>Следующие</NextLink>
                        )}
                    </nav>
                )}
            </section>
            <Addresses addresses={data.addresses} tag={data.tag} />
        </>
    );
}

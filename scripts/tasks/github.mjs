import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const repository = "Aidamirrrrrr/velsa";
const board = "PVT_kwHOCZVwFs4BvENA";
const query = `query($number:Int!, $needle:String!) {
  viewer { login }
  repository(owner:"Aidamirrrrrr",name:"velsa") {
    nameWithOwner defaultBranchRef { name target { oid } }
    refs(refPrefix:"refs/heads/",query:$needle,first:100) { nodes { name } pageInfo { hasNextPage } }
    pullRequests(states:OPEN,first:100) { nodes { number headRefName title author { login } } pageInfo { hasNextPage } }
    issue(number:$number) {
      number title state updatedAt body url
      assignees(first:5) { nodes { login } pageInfo { hasNextPage } }
      projectItems(first:10) { nodes { project { id } fieldValueByName(name:"Status") { ... on ProjectV2ItemFieldSingleSelectValue { name updatedAt } } } pageInfo { hasNextPage } }
      comments(last:1) { totalCount nodes { url updatedAt author { login } } }
      linkedBranches(first:50) { nodes { ref { name repository { nameWithOwner } } } pageInfo { hasNextPage } }
      issueDependenciesSummary { totalBlockedBy }
      blockedBy(first:50) { nodes { number state stateReason repository { nameWithOwner } } pageInfo { hasNextPage } }
      closedByPullRequestsReferences(first:50) { nodes { number state headRefName author{login} } pageInfo { hasNextPage } }
    }
  }
}`;

/** Выполняет только запросы GraphQL, не печатает тело ответа и данные авторизации при ошибке. */
export function readGitHub(document, variables = []) {
    let result;
    try {
        result = JSON.parse(
            execFileSync(
                "gh",
                [
                    "api",
                    "graphql",
                    "--hostname",
                    "github.com",
                    "-f",
                    `query=${document}`,
                    ...variables,
                ],
                { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 20_000 },
            ),
        );
    } catch {
        throw new Error(
            "Нет полных данных GitHub. Проверьте gh auth status и доступ к проекту Velsa.",
        );
    }
    if (!result.data || result.errors?.length) throw new Error("Неполный ответ GitHub.");
    return result.data;
}

function rows(connection) {
    if (
        connection?.pageInfo?.hasNextPage !== false ||
        !Array.isArray(connection.nodes) ||
        connection.nodes.some((node) => !node)
    )
        throw new Error("Список GitHub неполон. Нужна ручная проверка.");
    return connection.nodes;
}

function fields(body) {
    const criteria = body.split(/^## Критерии при[её]мки[ \t]*\r?$/im)[1]?.split(/^## /m)[0];
    const dependencies = [...body.matchAll(/^Зависимости:[ \t]*(.*)$/gim)];
    const list = dependencies.length === 1 ? dependencies[0][1].trim() : "";
    const risk = [...body.matchAll(/^Риск:[ \t]*([^\n.]+)(?:\.|$)/gim)];
    return {
        criteria: !!criteria && /^[-*] (?:\[[ xX]\] )?(?!\[|TODO\b|TBD\b)\S/im.test(criteria),
        risk:
            risk.length === 1 && /^(высокий|низкий)$/i.test(risk[0][1].trim())
                ? risk[0][1].trim().toLowerCase()
                : null,
        ids: /^нет$/i.test(list)
            ? []
            : /^#[1-9]\d{0,8}(?:,\s*#[1-9]\d{0,8}){0,19}$/.test(list)
              ? list.split(",").map((id) => Number(id.trim().slice(1)))
              : null,
    };
}

/** Сверяет ручное объявление зависимостей со структурированными блокировками GitHub. */
function dependencies(issue, ids, request) {
    const items = [...rows(issue.blockedBy)];
    if (issue.issueDependenciesSummary?.totalBlockedBy !== items.length)
        throw new Error("Не видны все зависимости.");
    const missing = (ids ?? []).filter(
        (id) =>
            !items.some(
                (item) => item.number === id && item.repository.nameWithOwner === repository,
            ),
    );
    if (missing.length) {
        // В запрос подставляются лишь уже проверенные целые номера, а не текст issue.
        const aliases = [...new Set(missing)].map(
            (id) =>
                `i${id}:issue(number:${id}){number state stateReason repository{nameWithOwner}}`,
        );
        const response = request(
            `query {repository(owner:"Aidamirrrrrr",name:"velsa"){${aliases.join("\n")}}}`,
        );
        for (const id of new Set(missing)) {
            const item = response.repository?.[`i${id}`];
            if (item?.number !== id || item.repository?.nameWithOwner !== repository)
                throw new Error(`Не видна зависимость #${id}.`);
            items.push(item);
        }
    }
    return items.map(({ number, state, stateReason, repository: repo }) => {
        if (!Number.isInteger(number) || !repo?.nameWithOwner || !state)
            throw new Error("Неизвестны данные зависимости.");
        return {
            number,
            repository: repo.nameWithOwner,
            state,
            completed: state === "CLOSED" && stateReason === "COMPLETED",
        };
    });
}

export function inspectGitHub(number, request) {
    const { viewer, repository: repo } = request(query, [
        "-F",
        `number=${number}`,
        "-f",
        `needle=${number}`,
    ]);
    const issue = repo?.issue;
    if (
        repo?.nameWithOwner !== repository ||
        repo.defaultBranchRef?.name !== "main" ||
        !/^[a-f0-9]{40}$/.test(repo.defaultBranchRef.target?.oid) ||
        !viewer?.login ||
        issue?.number !== number ||
        issue.url !== "https://github.com/" + repository + "/issues/" + number ||
        !issue.title ||
        !issue.updatedAt ||
        typeof issue.body !== "string"
    ) {
        throw new Error("Не удалось подтвердить репозиторий, задачу, пользователя или SHA main.");
    }
    const project = rows(issue.projectItems).filter((item) => item.project.id === board);
    const status = project.length === 1 ? project[0].fieldValueByName : null;
    const { criteria, risk, ids } = fields(issue.body);
    const last = issue.comments?.nodes?.[0];
    if (
        !Number.isInteger(issue.comments?.totalCount) ||
        issue.comments.totalCount < 0 ||
        !Array.isArray(issue.comments.nodes) ||
        issue.comments.nodes.length !== Math.min(issue.comments.totalCount, 1) ||
        (issue.comments.totalCount > 0 && (!last?.updatedAt || !last?.url))
    )
        throw new Error("История комментариев недоступна.");

    const remote = rows(repo.refs).map((ref) => ref.name);
    const linkedBranches = rows(issue.linkedBranches).map(({ ref }) => {
        if (!ref?.name || !ref.repository?.nameWithOwner)
            throw new Error("Связанная ветка недоступна.");
        return ref.repository.nameWithOwner + ":" + ref.name;
    });
    const open = rows(repo.pullRequests);
    const linked = rows(issue.closedByPullRequestsReferences);
    const assignees = rows(issue.assignees).map((person) => person.login);
    if (
        [...remote, ...assignees].some((value) => !value) ||
        open.some((pr) => !pr.number || !pr.title || !pr.headRefName) ||
        linked.some((pr) => !pr.number || !["OPEN", "MERGED", "CLOSED"].includes(pr.state))
    )
        throw new Error("Нет полных данных о ветках, исполнителях или PR.");

    return {
        viewer: viewer.login,
        number,
        url: issue.url,
        contentHash: createHash("sha256")
            .update(JSON.stringify([issue.title, issue.body]))
            .digest("hex"),
        main: repo.defaultBranchRef.target.oid,
        state: issue.state,
        updatedAt: issue.updatedAt,
        status: status?.name ?? null,
        statusUpdatedAt: status?.updatedAt ?? null,
        assignees,
        comments: issue.comments.totalCount,
        latest: last ?? null,
        criteria,
        risk,
        declared: ids !== null,
        dependencies: dependencies(issue, ids, request),
        remote,
        linkedBranches,
        open,
        linked: linked.filter((pr) => pr.state === "OPEN"),
    };
}

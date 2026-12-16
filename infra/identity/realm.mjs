export const matrix = [
  ["knowledge-api", "ks-admin", "project-reader", "knowledge.project.read"],
  ["knowledge-api", "ks-admin", "project-creator", "knowledge.project.create"],
  ["knowledge-api", "ks-admin", "project-editor", "knowledge.project.update"],
  ["knowledge-api", "ks-admin", "project-deleter", "knowledge.project.delete"],
  ["mcp-api", "mcp-console", "tool-discoverer", "mcp.discover"],
  ["mcp-api", "mcp-console", "project-tool-reader", "mcp.listProjects.execute"],
];

const bff = "portfolio-bff";
const resources = ["knowledge-api", "mcp-api"];
const rolesFor = id => matrix.filter(row => row[0] === id).map(row => row[2]);
function standardScope(name, protocolMappers) {
  return {
    name, protocol: "openid-connect", protocolMappers,
    attributes: { "include.in.token.scope": String(name !== "basic") },
  };
}

function identityClaim(name, mapper, config = {}) {
  return {
    name, protocol: "openid-connect", protocolMapper: mapper,
    config: { "access.token.claim": "false", "id.token.claim": "true", "userinfo.token.claim": "true", ...config },
  };
}

const audience = id => ({
  name: id + "-audience", protocol: "openid-connect", protocolMapper: "oidc-audience-mapper",
  config: { "included.client.audience": id, "access.token.claim": "true", "id.token.claim": "false" },
});
const roleMapper = (id, claim) => ({
  name: id + "-roles", protocol: "openid-connect", protocolMapper: "oidc-usermodel-client-role-mapper",
  config: {
    "usermodel.clientRoleMapping.clientId": id, "claim.name": claim,
    "jsonType.label": "String", multivalued: "true",
    "access.token.claim": "true", "id.token.claim": "false", "userinfo.token.claim": "false",
  },
});

export function makeRealm(lab, secret) {
  const { realm, app, callback } = lab;
  const base = {
    enabled: true, protocol: "openid-connect", publicClient: false, fullScopeAllowed: false,
    implicitFlowEnabled: false, directAccessGrantsEnabled: false, serviceAccountsEnabled: false,
    standardFlowEnabled: false, redirectUris: [], webOrigins: [],
    defaultClientScopes: [], optionalClientScopes: [],
  };
  return {
    realm, enabled: true, sslRequired: "all", registrationAllowed: false,
    resetPasswordAllowed: false, loginWithEmailAllowed: false, editUsernameAllowed: false,
    rememberMe: false, defaultSignatureAlgorithm: "RS256", bruteForceProtected: true,
    accessCodeLifespan: 60, accessCodeLifespanLogin: 300, accessTokenLifespan: 300,
    clientSessionIdleTimeout: 900, clientSessionMaxLifespan: 28800,
    ssoSessionIdleTimeout: 1800, ssoSessionMaxLifespan: 28800,
    revokeRefreshToken: true, refreshTokenMaxReuse: 0,
    clients: [
      ...resources.map(clientId => ({ ...base, clientId, bearerOnly: true })),
      {
        ...base, clientId: bff, standardFlowEnabled: true, clientAuthenticatorType: "client-secret",
        secret: secret("client"), redirectUris: [callback],
        attributes: {
          "pkce.code.challenge.method": "S256",
          "post.logout.redirect.uris": app + "/",
          "oauth2.device.authorization.grant.enabled": "false",
          "oidc.ciba.grant.enabled": "false",
          "standard.token.exchange.enabled": "false",
        },
        defaultClientScopes: ["basic", "profile", "email"],
        optionalClientScopes: ["ks-admin", "mcp-console"],
        protocolMappers: [audience(bff), roleMapper(bff, "portfolio_capabilities")],
      },
    ],
    roles: { client: {
      [bff]: matrix.map(row => ({ name: row[3] })),
      ...Object.fromEntries(resources.map(id => [id, matrix.filter(row => row[0] === id)
        .map(([, , name, capability]) => ({
          name, composite: true, composites: { client: { [bff]: [capability] } },
        }))])),
    } },
    clientScopes: [
      standardScope("basic", [{
        name: "sub", protocol: "openid-connect", protocolMapper: "oidc-sub-mapper",
        config: { "access.token.claim": "true" },
      }]),
      standardScope("profile", [identityClaim("full name", "oidc-full-name-mapper")]),
      standardScope("email", [
        identityClaim("email", "oidc-usermodel-attribute-mapper", {
          "user.attribute": "email", "claim.name": "email", "jsonType.label": "String",
        }),
        identityClaim("email verified", "oidc-usermodel-property-mapper", {
          "user.attribute": "emailVerified", "claim.name": "email_verified", "jsonType.label": "boolean",
        }),
      ]),
      ...resources.map(id => standardScope(matrix.find(row => row[0] === id)[1],
        [audience(id), roleMapper(id, "resource_access." + id + ".roles")])),
    ],
    clientScopeMappings: {
      [bff]: [{ client: bff, roles: matrix.map(row => row[3]) }],
      ...Object.fromEntries(resources.map(id => [id, [{
        clientScope: matrix.find(row => row[0] === id)[1], roles: rolesFor(id),
      }]])),
    },
    users: ["reader", "operator"].map(person => ({
      username: "lab-" + person, firstName: "Lab", lastName: person, enabled: true,
      email: person + "@" + realm + ".invalid", emailVerified: true,
      credentials: [{ type: "password", value: secret(person), temporary: false }],
      clientRoles: Object.fromEntries(resources.map(id =>
        [id, person === "reader" ? rolesFor(id).slice(0, 1) : rolesFor(id)])),
    })),
  };
}

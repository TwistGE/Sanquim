// Valida o corpo (req.dados) ou a query string (req.filtros) com um schema zod.
export const validar = (schema) => (req, _res, next) => {
  req.dados = schema.parse(req.body ?? {});
  next();
};

export const validarFiltros = (schema) => (req, _res, next) => {
  req.filtros = schema.parse(req.query ?? {});
  next();
};

const ApiError = require('../utils/ApiError')

module.exports = function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query
    })

    if (!result.success) {
      const details = result.error.issues.map(i => ({ path: i.path.join('.'), message: i.message }))
      return next(new ApiError(422, 'Validation error', details))
    }

    req.validated = result.data
    next()
  }
}

import { RuleTester } from 'oxlint/plugins-dev'
import rule from '../customRules/proper-nextbase-logger-usage.js'

const ruleTester = new RuleTester()

// Example tests for the rule
ruleTester.run('no-improper-nextbase-logger-error', rule, {
  valid: [
    // Valid: nextbase.logger.error with object containing { msg, err }
    {
      code: "nextbase.logger.error({ msg: 'some message', err })",
    },
    // Valid: nextbase.logger.error with a single string
    {
      code: "nextbase.logger.error('Some error message')",
    },
    // Valid: nextbase.logger.error with a templated string
    {
      code: 'nextbase.logger.error(`Some error message`)',
    },
    // Valid: *.nextbase.logger.error with object
    {
      code: "this.nextbase.logger.error({ msg: 'another message', err })",
    },
    {
      code: "args.req.nextbase.logger.error({ msg: 'different message', err })",
    },
  ],

  invalid: [
    // Invalid: nextbase.logger.error with both string and error
    {
      code: "nextbase.logger.error('Some error message', err)",
      errors: [
        {
          messageId: 'improperUsage',
        },
      ],
    },
    // Invalid: nextbase.logger.error with both templated string and error
    {
      code: 'nextbase.logger.error(`Some error message`, err)',
      errors: [
        {
          messageId: 'improperUsage',
        },
      ],
    },
    // Invalid: *.nextbase.logger.error with both string and error
    {
      code: "this.nextbase.logger.error('Some error message', error)",
      errors: [
        {
          messageId: 'improperUsage',
        },
      ],
    },
    {
      code: "args.req.nextbase.logger.error('Some error message', err)",
      errors: [
        {
          messageId: 'improperUsage',
        },
      ],
    },
    // Invalid: nextbase.logger.error with object containing 'message' key
    {
      code: "nextbase.logger.error({ message: 'not the right property name' })",
      errors: [
        {
          messageId: 'wrongMessageField',
        },
      ],
    },
    // Invalid: *.nextbase.logger.error with object containing 'error' key
    {
      code: "this.nextbase.logger.error({ msg: 'another message', error })",
      errors: [
        {
          messageId: 'wrongErrorField',
        },
      ],
    },
  ],
})

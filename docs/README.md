# docs

- [api-contract.md](api-contract.md): the only interface between the two frontends and n8n. The frontends' mock APIs implement exactly this contract, and the n8n workflows must match it.

If the contract changes, update this file first, then the mocks, then the workflows.

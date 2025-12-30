# Project Name

Chestiny Backend

## Installation

### Task Runner

This project uses [Task](https://taskfile.dev/) as a task runner. To install Task, run:

```bash
go install github.com/go-task/task/v3/cmd/task@latest
```

Make sure that your Go binary directory is in your PATH so you can use the `task` command.

### Live Reloading with Air

For development with live reloading, this project uses [Air](https://github.com/cosmtrek/air). To install Air, run:

```bash
go install github.com/cosmtrek/air@latest
```

## Available Commands

Task provides several useful commands to help with development. Here are the available commands:

### `task run`

Runs the application directly from source code with no hot module refresher.

```bash
task run
```

### `task build`

Builds the application binary. The executable will be created in the `bin/` directory.

```bash
task build
```

### `task start`

Runs the built executable. Make sure you've built the application first using `task build`.

```bash
task start
```

### `task tidy`

Cleans up Go modules by running `go mod tidy`.

```bash
task tidy
```

### `task dev`

Runs the application with live reloading using Air (requires a custom `.air.toml` configuration).

```bash
task dev
```

### `task air-init   (Use this only if the air.toml is not present)`

Generates a default Air configuration file (`.air.toml`).

```bash
task air-init
```

> **Note:** After running `task air-init`, you should edit the generated `.air.toml` file and update the `cmd` configuration to:
>
> ```toml
> cmd = "go build -o ./tmp/main.exe cmd/api/main.go"
> ```
>
> Then you can run `task dev` or simply `air` to start the application with live reloading.

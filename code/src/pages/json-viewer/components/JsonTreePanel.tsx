import { useMemo } from "react";
import { Braces, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { Badge, Button, Card, CardBody, CardHeader, EmptyState } from "@/components/ui";
import { TreeProvider, useTreeContext } from "../context/TreeContext";
import { computeStats, type ParseError } from "../utils/jsonUtils";
import TreeNode from "./TreeNode";

function TreeControls() {
  const { triggerExpand, triggerCollapse } = useTreeContext();
  return (
    <>
      <Button size="icon" variant="ghost" title="Expand all" onClick={triggerExpand}>
        <ChevronsUpDown className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="ghost" title="Collapse all" onClick={triggerCollapse}>
        <ChevronsDownUp className="h-4 w-4" />
      </Button>
    </>
  );
}

interface Props {
  data: unknown;
  error: ParseError | null;
  highlightPath: string | null;
  hasInput: boolean;
}

export function JsonTreePanel({ data, error, highlightPath, hasInput }: Props) {
  const stats = useMemo(() => (data !== null && data !== undefined ? computeStats(data) : null), [data]);

  return (
    <TreeProvider>
      <Card className="min-h-[26rem]">
        <CardHeader
          title="Tree"
          subtitle={
            stats ? `${stats.nodes} nodes - depth ${stats.depth} - ${stats.objects} objects, ${stats.arrays} arrays` : "Nothing parsed yet"
          }
          actions={
            <>
              <Badge tone={error ? "danger" : hasInput && data !== null ? "ok" : "neutral"}>
                {error ? "Invalid" : hasInput && data !== null ? "Valid JSON" : "Empty"}
              </Badge>
              <TreeControls />
            </>
          }
        />
        <CardBody className="p-3">
          {error ? (
            <EmptyState
              icon={Braces}
              title="This is not valid JSON yet"
              description={error.message}
              className="border-danger/35"
            />
          ) : data === null || data === undefined ? (
            <EmptyState
              icon={Braces}
              title="Nothing to show"
              description="Paste or load JSON on the left and the tree appears here."
            />
          ) : (
            <div className="scrollable max-h-[70vh] flex-1 pr-1">
              <TreeNode keyName="root" value={data} path="$" depth={0} selectedPath={highlightPath} />
            </div>
          )}
        </CardBody>
      </Card>
    </TreeProvider>
  );
}
